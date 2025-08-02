import express from 'express';
export default function setupAnalyticsRoutes(logStore, cluster = null) {
    const router = express.Router();
    // Get metrics
    router.get('/metrics', (req, res) => {
        try {
            const metrics = logStore.getMetrics();
            // Add cluster metrics if available
            if (cluster) {
                const clusterMetrics = cluster.getClusterMetrics();
                metrics.cluster = clusterMetrics;
            }
            res.json(metrics);
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch metrics', message: error.message });
        }
    });
    // Get route analytics  
    router.get('/routes', async (req, res) => {
        try {
            const limit = parseInt(req.query.limit) || 20;
            let topRoutes;
            // Get from cluster if available for distributed analytics
            if (cluster) {
                const clusterMetrics = cluster.getClusterMetrics();
                topRoutes = Object.entries(clusterMetrics.routes || {})
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, limit)
                    .map(([route, count]) => ({ route, count }));
            }
            else {
                topRoutes = logStore.getTopRoutes ? logStore.getTopRoutes(limit) : [];
            }
            // Enhance route data with additional metrics
            const enhancedRoutes = await Promise.all(topRoutes.map(async (routeData) => {
                const route = routeData.route;
                // Get logs for this route to calculate additional metrics
                const routeLogs = logStore.getLogs({ route, limit: 1000 });
                const logs = routeLogs.logs || [];
                if (logs.length === 0) {
                    return {
                        route: route,
                        requests: routeData.count || 0,
                        errorRate: 0,
                        averageResponseTime: 0
                    };
                }
                // Calculate error rate
                const errors = logs.filter(log => log.statusCode && log.statusCode >= 400).length;
                const errorRate = logs.length > 0 ? (errors / logs.length * 100).toFixed(2) : 0;
                // Calculate average response time
                const responseTimes = logs
                    .map(log => log.responseTime || log.duration || 0)
                    .filter(time => time > 0);
                const averageResponseTime = responseTimes.length > 0
                    ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
                    : 0;
                return {
                    route: route,
                    requests: routeData.count || logs.length,
                    errorRate: parseFloat(errorRate),
                    averageResponseTime: averageResponseTime
                };
            }));
            res.json({
                routeBreakdown: enhancedRoutes
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch route analytics', message: error.message });
        }
    });
    // Get error analytics
    router.get('/errors', async (req, res) => {
        try {
            let errorLogs;
            // Use MongoDB for better error analytics if available
            if (logStore.getLogsFromMongoDB) {
                const result = await logStore.getLogsFromMongoDB({
                    status: '4', // 4xx and 5xx errors
                    limit: 1000
                });
                errorLogs = result;
            }
            else {
                errorLogs = logStore.getLogs({ level: 'error', limit: 100 });
            }
            const errorsByRoute = {};
            const errorsByTime = {};
            errorLogs.logs.forEach(log => {
                // Group by route
                const route = log.path || log.url;
                if (route) {
                    errorsByRoute[route] = (errorsByRoute[route] || 0) + 1;
                }
                // Group by hour
                const hour = new Date(log.timestamp).toISOString().slice(0, 13);
                errorsByTime[hour] = (errorsByTime[hour] || 0) + 1;
            });
            res.json({
                totalErrors: errorLogs.total,
                errorsByRoute: Object.entries(errorsByRoute)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10)
                    .map(([route, count]) => ({ route, count })),
                errorsByTime,
                source: errorLogs.source || 'memory'
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch error analytics', message: error.message });
        }
    });
    // Get performance analytics
    router.get('/performance', (req, res) => {
        try {
            const metrics = logStore.getMetrics();
            const performance = {
                totalRequests: metrics.totalRequests,
                totalErrors: metrics.totalErrors,
                errorRate: metrics.totalRequests > 0 ?
                    (metrics.totalErrors / metrics.totalRequests * 100).toFixed(2) : 0,
                averageResponseTime: Math.round(metrics.averageResponseTime || 0),
                requestsByMethod: metrics.requests,
                statusCodeDistribution: metrics.statusCodes,
                topRoutes: metrics.topRoutes || []
            };
            res.json(performance);
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch performance analytics', message: error.message });
        }
    });
    return router;
}
//# sourceMappingURL=analytics.js.map