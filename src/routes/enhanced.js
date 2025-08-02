import express from 'express';

/**
 * Enhanced API Routes for Modular LogStore
 * 
 * Provides:
 * - Real-time metrics and analytics
 * - Advanced filtering and search
 * - Plugin system endpoints
 * - Performance optimization
 * - Health monitoring
 */
export default function setupEnhancedRoutes(logStore, cluster = null) {
  const router = express.Router();

  // Enhanced metrics endpoint with real-time data
  router.get('/metrics/enhanced', async (req, res) => {
    try {
      const metrics = await logStore.getAdvancedMetrics();
      const realTimeAnalytics = logStore.getRealTimeAnalytics();
      const systemStatus = await logStore.getSystemStatus();
      
      res.json({
        ...metrics,
        realTime: realTimeAnalytics,
        system: systemStatus,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch enhanced metrics', 
        message: error.message 
      });
    }
  });

  // Advanced logs endpoint with better filtering
  router.get('/logs/enhanced', async (req, res) => {
    try {
      const {
        limit = 50,
        offset = 0,
        level,
        method,
        status,
        search,
        startDate,
        endDate,
        route,
        includeArchived = false,
        sortBy = 'timestamp',
        sortOrder = 'desc',
        includeMetrics = false
      } = req.query;

      const options = {
        limit: parseInt(limit),
        offset: parseInt(offset),
        level,
        method,
        status,
        search,
        startDate,
        endDate,
        route,
        includeArchived: includeArchived === 'true',
        sortBy,
        sortOrder
      };

      const logs = logStore.getLogs(options);
      
      let response = { ...logs };
      
      if (includeMetrics === 'true') {
        const metrics = logStore.getAdvancedMetrics();
        response.metrics = metrics;
      }

      res.json(response);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch enhanced logs', 
        message: error.message 
      });
    }
  });

  // Database-specific logs endpoint
  router.get('/logs/database', async (req, res) => {
    try {
      const {
        limit = 50,
        offset = 0,
        level,
        method,
        status,
        search,
        startDate,
        endDate,
        route,
        sortBy = 'timestamp',
        sortOrder = 'desc'
      } = req.query;

      const options = {
        limit: parseInt(limit),
        offset: parseInt(offset),
        level,
        method,
        status,
        search,
        startDate,
        endDate,
        route,
        sortBy,
        sortOrder
      };

      const logs = await logStore.getLogsFromDatabase(options);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch database logs', 
        message: error.message 
      });
    }
  });

  // Performance analytics endpoint
  router.get('/analytics/performance', async (req, res) => {
    try {
      const metrics = logStore.getAdvancedMetrics();
      const performanceReport = logStore.generatePerformanceReport();
      
      res.json({
        performance: metrics.performance,
        business: metrics.business,
        recommendations: performanceReport.recommendations,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch performance analytics', 
        message: error.message 
      });
    }
  });

  // System health endpoint
  router.get('/health/enhanced', async (req, res) => {
    try {
      const health = await logStore.healthCheck();
      const systemStatus = logStore.getSystemStatus();
      const recommendations = logStore.getSystemRecommendations();
      
      res.json({
        ...health,
        system: systemStatus,
        recommendations,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch enhanced health', 
        message: error.message 
      });
    }
  });

  // Export data endpoint with multiple formats
  router.get('/export/enhanced', async (req, res) => {
    try {
      const { format = 'json', ...options } = req.query;
      
      const data = await logStore.exportAllData(format, options);
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=monitoring-export.csv');
        res.send(data);
      } else if (format === 'jsonl') {
        res.setHeader('Content-Type', 'application/jsonl');
        res.setHeader('Content-Disposition', 'attachment; filename=monitoring-export.jsonl');
        res.send(data);
      } else {
        res.json(data);
      }
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to export data', 
        message: error.message 
      });
    }
  });

  // Plugin system endpoints
  router.get('/plugins', (req, res) => {
    try {
      const plugins = logStore.pluginManager ? logStore.pluginManager.getPlugins() : [];
      const pluginStatuses = logStore.pluginManager ? logStore.pluginManager.getPluginStatuses() : {};
      
      res.json({
        plugins: plugins.map(plugin => ({
          name: plugin.name,
          version: plugin.version,
          description: plugin.metadata.description,
          enabled: plugin.enabled,
          status: plugin.getStatus().status,
          ...plugin.getStatus()
        })),
        statuses: pluginStatuses
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch plugins', 
        message: error.message 
      });
    }
  });

  // ML Analytics endpoints
  router.get('/ml/insights', (req, res) => {
    try {
      const mlPlugin = logStore.pluginManager?.getPlugin('ml-analytics');
      if (mlPlugin) {
        const insights = mlPlugin.getMLInsights();
        res.json(insights);
      } else {
        res.json({
          message: 'ML Analytics plugin not available',
          models: null,
          predictions: [],
          anomalies: [],
          trends: []
        });
      }
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch ML insights', 
        message: error.message 
      });
    }
  });

  // Alerts endpoint
  router.get('/alerts', (req, res) => {
    try {
      const alertingPlugin = logStore.pluginManager?.getPlugin('alerting');
      if (alertingPlugin) {
        const alerts = alertingPlugin.getRecentAlerts(50);
        res.json({ alerts });
      } else {
        res.json({ alerts: [] });
      }
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch alerts', 
        message: error.message 
      });
    }
  });

  // System optimization endpoint
  router.post('/optimize', async (req, res) => {
    try {
      await logStore.optimizeSystem();
      res.json({
        message: 'System optimization completed',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to optimize system', 
        message: error.message 
      });
    }
  });

  // Memory statistics endpoint
  router.get('/memory/stats', (req, res) => {
    try {
      const memoryStats = logStore.getMemoryStats();
      res.json(memoryStats);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch memory stats', 
        message: error.message 
      });
    }
  });

  // Database statistics endpoint
  router.get('/database/stats', async (req, res) => {
    try {
      const databaseStats = await logStore.getDatabaseStats();
      res.json(databaseStats);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch database stats', 
        message: error.message 
      });
    }
  });

  // Persistence statistics endpoint
  router.get('/persistence/stats', async (req, res) => {
    try {
      const persistenceStats = await logStore.getPersistenceStats();
      res.json(persistenceStats);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch persistence stats', 
        message: error.message 
      });
    }
  });

  // Real-time analytics endpoint
  router.get('/analytics/realtime', (req, res) => {
    try {
      const realTimeAnalytics = logStore.getRealTimeAnalytics();
      res.json(realTimeAnalytics);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch real-time analytics', 
        message: error.message 
      });
    }
  });

  // Aggregated metrics endpoint
  router.get('/metrics/aggregated', async (req, res) => {
    try {
      const aggregatedMetrics = await logStore.getAggregatedMetrics();
      res.json(aggregatedMetrics);
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch aggregated metrics', 
        message: error.message 
      });
    }
  });

  // Backup endpoint
  router.post('/backup', async (req, res) => {
    try {
      const { path } = req.body;
      const backupData = await logStore.backupDatabase(path);
      res.json({
        message: 'Backup completed successfully',
        backup: backupData,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to create backup', 
        message: error.message 
      });
    }
  });

  // Restore endpoint
  router.post('/restore', async (req, res) => {
    try {
      const { path } = req.body;
      const restoreData = await logStore.restoreDatabase(path);
      res.json({
        message: 'Restore completed successfully',
        restore: restoreData,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to restore from backup', 
        message: error.message 
      });
    }
  });

  return router;
} 