import express from 'express';
import consoleCapture from '../utils/consoleCapture.js';
export default function setupLogRoutes(logStore, cluster = null) {
    const router = express.Router();
    // Get logs with enhanced MongoDB support
    router.get('/', async (req, res) => {
        try {
            const options = {
                limit: parseInt(req.query.limit) || 50,
                offset: parseInt(req.query.offset) || 0,
                level: req.query.level,
                method: req.query.method,
                status: req.query.status,
                search: req.query.search,
                startDate: req.query.startDate,
                endDate: req.query.endDate,
                route: req.query.route,
                sortBy: req.query.sortBy || 'timestamp',
                sortOrder: req.query.sortOrder || 'desc',
                includeArchived: req.query.includeArchived === 'true',
                includeHistorical: req.query.includeHistorical === 'true',
                includeConsoleLogs: req.query.includeConsoleLogs === 'true'
            };
            let result;
            // Use MongoDB for complex queries if available
            if (logStore.getLogsFromMongoDB && (options.includeHistorical || options.startDate || options.endDate)) {
                result = await logStore.getLogsFromMongoDB(options);
            }
            else {
                result = logStore.getLogs(options);
            }
            // Include console logs if requested
            if (options.includeConsoleLogs) {
                const consoleLogs = consoleCapture.getLogs(1000);
                result.consoleLogs = consoleLogs;
                result.totalConsoleLogs = consoleLogs.length;
            }
            // Add debugging information if no logs found
            if (result.logs.length === 0) {
                result.debug = {
                    message: 'No logs found',
                    sources: {
                        memory: logStore.memoryLogs?.length || 0,
                        archive: logStore.archivedLogs?.length || 0,
                        mongodb: logStore.mongoCollection ? 'available' : 'not configured'
                    },
                    filters: options
                };
            }
            res.json(result);
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch logs', message: error.message });
        }
    });
    // Get specific log by ID
    router.get('/:id', async (req, res) => {
        try {
            const logId = req.params.id;
            // Try memory first
            let log = logStore.getLogById ? logStore.getLogById(logId) : null;
            // If not found and MongoDB available, search there
            if (!log && logStore.mongoCollection) {
                log = await logStore.mongoCollection.findOne({ id: logId });
            }
            if (log) {
                res.json(log);
            }
            else {
                res.status(404).json({ error: 'Log not found' });
            }
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch log', message: error.message });
        }
    });
    // Get route-specific debug information
    router.get('/debug/route', async (req, res) => {
        try {
            const route = req.query.route;
            if (!route) {
                return res.status(400).json({ error: 'Route parameter is required' });
            }
            // Get logs for this specific route
            const options = {
                limit: 1000,
                route: route,
                sortBy: 'timestamp',
                sortOrder: 'desc'
            };
            let result;
            if (logStore.getLogsFromMongoDB) {
                result = await logStore.getLogsFromMongoDB(options);
            }
            else {
                result = logStore.getLogs(options);
            }
            const logs = result.logs || [];
            // Calculate route-specific metrics
            const metrics = {
                totalRequests: logs.length,
                errors: logs.filter(log => log.statusCode >= 400).length,
                averageResponseTime: 0,
                statusCodes: {},
                methods: {}
            };
            if (logs.length > 0) {
                const responseTimes = logs
                    .map(log => log.responseTime || 0)
                    .filter(time => time > 0);
                metrics.averageResponseTime = responseTimes.length > 0
                    ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
                    : 0;
                // Count by status code
                logs.forEach(log => {
                    const status = log.statusCode?.toString() || 'unknown';
                    metrics.statusCodes[status] = (metrics.statusCodes[status] || 0) + 1;
                });
                // Count by method
                logs.forEach(log => {
                    const method = log.method || 'unknown';
                    metrics.methods[method] = (metrics.methods[method] || 0) + 1;
                });
            }
            res.json({
                route,
                metrics,
                recentLogs: logs.slice(0, 10),
                totalLogs: logs.length
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch route debug info', message: error.message });
        }
    });
    // Export logs
    router.get('/export/:format', async (req, res) => {
        try {
            const format = req.params.format;
            const options = {
                limit: parseInt(req.query.limit) || 10000,
                startDate: req.query.startDate,
                endDate: req.query.endDate,
                level: req.query.level
            };
            if (!['json', 'csv'].includes(format)) {
                return res.status(400).json({ error: 'Unsupported format. Use json or csv' });
            }
            const data = await logStore.exportLogs(format, options);
            const filename = `logs-${new Date().toISOString().split('T')[0]}.${format}`;
            res.setHeader('Content-Type', format === 'json' ? 'application/json' : 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(data);
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to export logs', message: error.message });
        }
    });
    // Clear logs
    router.delete('/', async (req, res) => {
        try {
            await logStore.clearLogs();
            res.json({
                message: 'Logs cleared successfully',
                timestamp: new Date().toISOString()
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to clear logs', message: error.message });
        }
    });
    return router;
}
//# sourceMappingURL=logs.js.map