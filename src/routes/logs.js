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
      let dataSource = 'memory';
      
      // Use MongoDB for complex queries if available
      if (logStore.getLogsFromMongoDB && (options.includeHistorical || options.startDate || options.endDate)) {
        result = await logStore.getLogsFromMongoDB(options);
        dataSource = 'database';
      } else {
        result = logStore.getLogs(options);
        dataSource = 'memory';
      }

      // Include console logs if requested
      if (options.includeConsoleLogs) {
        const consoleLogs = consoleCapture.getLogs(1000);
        result.consoleLogs = consoleLogs;
        result.totalConsoleLogs = consoleLogs.length;
      }

      // Add debugging information
      result.debug = {
        dataSource,
        memoryLogs: logStore.memoryLogs?.length || 0,
        archivedLogs: logStore.archivedLogs?.length || 0,
        databaseLogs: dataSource === 'database' ? result.total : 'N/A',
        filters: options
      };

      // Add debugging information if no logs found
      if (result.logs.length === 0) {
        result.debug.message = 'No logs found';
        result.debug.sources = {
          memory: logStore.memoryLogs?.length || 0,
          archive: logStore.archivedLogs?.length || 0,
          mongodb: logStore.mongoCollection ? 'available' : 'not configured'
        };
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch logs', message: error.message });
    }
  });

  // Get database logs only (for debugging discrepancy)
  router.get('/database', async (req, res) => {
    try {
      if (!logStore.getLogsFromMongoDB) {
        return res.status(400).json({ 
          error: 'Database not configured',
          message: 'This endpoint requires MongoDB to be configured'
        });
      }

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
        sortOrder: req.query.sortOrder || 'desc'
      };

      const result = await logStore.getLogsFromMongoDB(options);

      // Add database statistics
      const dbStats = await logStore.getDatabaseStats();
      result.databaseStats = dbStats;

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch database logs', message: error.message });
    }
  });

  // Get error logs specifically
  router.get('/errors', async (req, res) => {
    try {
      const options = {
        limit: parseInt(req.query.limit) || 100,
        offset: parseInt(req.query.offset) || 0,
        level: 'error',
        method: req.query.method,
        status: req.query.status,
        search: req.query.search,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        route: req.query.route,
        sortBy: req.query.sortBy || 'timestamp',
        sortOrder: req.query.sortOrder || 'desc',
        includeHistorical: req.query.includeHistorical === 'true'
      };

      let result;
      
      // Use MongoDB for complex queries if available
      if (logStore.getLogsFromMongoDB && (options.includeHistorical || options.startDate || options.endDate)) {
        result = await logStore.getLogsFromMongoDB(options);
      } else {
        result = logStore.getLogs(options);
      }

      // Add error statistics
      const errorStats = {
        totalErrors: result.total,
        errorTypes: {},
        topErrorRoutes: [],
        errorRate: 0
      };

      // Calculate error statistics
      if (result.logs && result.logs.length > 0) {
        const errorTypes = {};
        const routeErrors = {};
        
        result.logs.forEach(log => {
          // Count error types
          const errorType = log.statusCode >= 500 ? 'server' : 'client';
          errorTypes[errorType] = (errorTypes[errorType] || 0) + 1;
          
          // Count route errors
          const route = log.path || log.url;
          if (route) {
            routeErrors[route] = (routeErrors[route] || 0) + 1;
          }
        });

        errorStats.errorTypes = errorTypes;
        errorStats.topErrorRoutes = Object.entries(routeErrors)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 10)
          .map(([route, count]) => ({ route, count }));
      }

      result.errorStats = errorStats;

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch error logs', message: error.message });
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
      } else {
        res.status(404).json({ error: 'Log not found' });
      }
    } catch (error) {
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
      } else {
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

    } catch (error) {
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

    } catch (error) {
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
    } catch (error) {
      res.status(500).json({ error: 'Failed to clear logs', message: error.message });
    }
  });

  return router;
} 