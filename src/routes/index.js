import express from 'express';
import setupLogRoutes from './logs.js';
import setupConsoleRoutes from './console.js';
import setupAnalyticsRoutes from './analytics.js';
import setupClusterRoutes from './cluster.js';
import setupEnhancedRoutes from './enhanced.js';
import consoleCapture from '../utils/consoleCapture.js';

export default function setupRoutes(logStore, cluster = null) {
  const router = express.Router();

  // Setup modular routes
  router.use('/logs', setupLogRoutes(logStore, cluster));
  router.use('/console', setupConsoleRoutes());
  router.use('/analytics', setupAnalyticsRoutes(logStore, cluster));
  router.use('/cluster', setupClusterRoutes(logStore, cluster));
  
  // Add metrics endpoint for frontend compatibility
  router.get('/metrics', (req, res) => {
    try {
      const metrics = logStore.getMetrics();
      
      // Add cluster metrics if available
      if (cluster) {
        const clusterMetrics = cluster.getClusterMetrics();
        metrics.cluster = clusterMetrics;
      }
      
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch metrics', message: error.message });
    }
  });
  
  // Setup enhanced routes
  const enhancedRoutes = setupEnhancedRoutes(logStore, cluster);
  router.use('/', enhancedRoutes);

  // Health check endpoint with proper heap limit
  router.get('/health', (req, res) => {
    const memoryUsage = process.memoryUsage();
    
    // Get the actual heap limit - check if heapLimit is available, otherwise use 8GB default
    let heapLimit = memoryUsage.heapLimit;
    
    // If heapLimit is not available or is 0, use the 8GB default from sherlock-BE
    if (!heapLimit || heapLimit === 0) {
      // Check if we're running with the 8GB heap limit from sherlock-BE
      const v8Flags = process.execArgv || [];
      const maxOldSpaceSize = v8Flags.find(arg => arg.includes('--max-old-space-size'));
      
      if (maxOldSpaceSize) {
        const sizeMatch = maxOldSpaceSize.match(/--max-old-space-size=(\d+)/);
        if (sizeMatch) {
          heapLimit = parseInt(sizeMatch[1]) * 1024 * 1024; // Convert MB to bytes
        }
      }
      
      // If still not found, use 8GB default
      if (!heapLimit || heapLimit === 0) {
        heapLimit = 8 * 1024 * 1024 * 1024; // 8GB in bytes
      }
    }
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        heapLimit: heapLimit,
        heapUtilization: (memoryUsage.heapUsed / heapLimit * 100).toFixed(1),
        external: memoryUsage.external,
        rss: memoryUsage.rss
      },
      system: {
        platform: process.platform,
        version: process.version,
        pid: process.pid,
        nodeEnv: process.env.NODE_ENV || 'development'
      },
      monitoring: {
        level: process.env.MONITORING_LEVEL || 'level3',
        instanceId: logStore?.config?.instanceId || 'unknown',
        logsCount: logStore?.memoryLogs?.length || 0,
        archivedCount: logStore?.archivedLogs?.length || 0
      }
    });
  });

  // Database connections endpoint
  router.get('/database-connections', (req, res) => {
    try {
      // Try to get mongoose connection from different possible locations
      let mongooseConnection = logStore?.config?.database?.mongooseConnection;
      
      // If not found in config, try to get from the database client
      if (!mongooseConnection && logStore?.client) {
        // The client might be the mongoose connection itself
        if (logStore.client.readyState !== undefined) {
          mongooseConnection = logStore.client;
        }
      }
      
      // If still not found, try to get from the database connection
      if (!mongooseConnection && logStore?.db) {
        if (logStore.db.readyState !== undefined) {
          mongooseConnection = logStore.db;
        }
      }
      
      console.log('🔍 Database connections endpoint - mongooseConnection found:', !!mongooseConnection);
      
      if (!mongooseConnection) {
        return res.json({
          status: 'no_connection',
          message: 'No Mongoose connection available',
          timestamp: new Date().toISOString()
        });
      }
      
      // Get connection pool information with better error handling
      let poolStats;
      
      // Check if we have a valid connection with database access
      const hasDbAccess = mongooseConnection.db && mongooseConnection.readyState === 1;
      
      console.log('🔍 Pool stats - hasDbAccess:', hasDbAccess, 'readyState:', mongooseConnection.readyState);
      
      if (hasDbAccess) {
        try {
          poolStats = mongooseConnection.db.admin().command({ serverStatus: 1 })
            .then(stats => {
              console.log('✅ Got MongoDB server status:', {
                connections: stats.connections,
                pool: stats.connections
              });
              return {
                connections: {
                  current: stats.connections?.current || 0,
                  available: stats.connections?.available || 0,
                  pending: stats.connections?.pending || 0,
                  total: stats.connections?.total || 0
                },
                pool: {
                  active: stats.connections?.active || 0,
                  idle: stats.connections?.idle || 0,
                  total: stats.connections?.total || 0
                }
              };
            })
            .catch((error) => {
              console.error('Failed to get MongoDB server status:', error);
              // Fallback to basic connection info
              return {
                connections: {
                  current: mongooseConnection.readyState === 1 ? 1 : 0,
                  available: mongooseConnection.readyState === 1 ? 1 : 0,
                  pending: 0,
                  total: 1
                },
                pool: {
                  active: mongooseConnection.readyState === 1 ? 1 : 0,
                  idle: 0,
                  total: 1
                }
              };
            });
        } catch (error) {
          console.error('Error accessing MongoDB admin:', error);
          poolStats = Promise.resolve({
            connections: {
              current: mongooseConnection.readyState === 1 ? 1 : 0,
              available: mongooseConnection.readyState === 1 ? 1 : 0,
              pending: 0,
              total: 1
            },
            pool: {
              active: mongooseConnection.readyState === 1 ? 1 : 0,
              idle: 0,
              total: 1
            }
          });
        }
      } else {
        // Connection not ready, provide basic info
        console.log('⚠️ Connection not ready for pool stats, providing basic info');
        poolStats = Promise.resolve({
          connections: {
            current: mongooseConnection.readyState === 1 ? 1 : 0,
            available: mongooseConnection.readyState === 1 ? 1 : 0,
            pending: 0,
            total: 1
          },
          pool: {
            active: mongooseConnection.readyState === 1 ? 1 : 0,
            idle: 0,
            total: 1
          }
        });
      }
      
      // Get connection state with better error handling
      const connectionState = {
        readyState: mongooseConnection.readyState,
        state: mongooseConnection.readyState === 1 ? 'connected' : 
               mongooseConnection.readyState === 0 ? 'disconnected' : 
               mongooseConnection.readyState === 2 ? 'connecting' : 'disconnecting',
        host: mongooseConnection.host || 'unknown',
        port: mongooseConnection.port || 'unknown',
        name: mongooseConnection.name || 'unknown'
      };

      // Add connection details for debugging
      console.log('🔍 Database connection state:', {
        readyState: mongooseConnection.readyState,
        hasDb: !!mongooseConnection.db,
        host: mongooseConnection.host,
        name: mongooseConnection.name
      });
      
      Promise.resolve(poolStats).then(stats => {
        res.json({
          status: 'success',
          timestamp: new Date().toISOString(),
          connection: connectionState,
          pool: stats,
          monitoring: {
            collection: logStore?.config?.database?.collection || 'monitoring_logs',
            database: logStore?.config?.database?.database || 'unknown'
          }
        });
      });
      
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to fetch database connections', 
        message: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Configuration endpoint for frontend
  router.get('/config', (req, res) => {
    try {
      // Get the actual basePath from the logStore config
      const basePath = logStore?.config?.basePath || '/monitoring';
      
      const config = {
        baseUrl: basePath,
        routes: {
          health: '/health',
          logs: '/logs',
          metrics: '/metrics',
          console: '/console-logs',
          stream: '/stream',
          consoleStream: '/console-stream',
          export: '/export',
          instances: '/instances',
          analytics: {
            routes: '/analytics/routes',
            errors: '/analytics/errors'
          },
          debug: {
            route: '/debug/route',
            performance: '/performance/route'
          }
        },
        projectName: logStore?.config?.projectName || 'sherlock-monitoring',
        instanceId: logStore?.config?.instanceId || 'unknown',
        level: process.env.MONITORING_LEVEL || 'level3',
        timestamp: new Date().toISOString()
      };
      
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch configuration', message: error.message });
    }
  });

  // Instances endpoint for Level 3 monitoring
  router.get('/instances', async (req, res) => {
    try {
      // Get all instances from the database
      const instances = logStore.getInstances ? await logStore.getInstances() : [];
      
      res.json({
        instances: instances,
        total: instances.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch instances', message: error.message });
    }
  });

  // Direct console-logs endpoint (for React dashboard compatibility)
  router.get('/console-logs', (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 1000;
      const logs = consoleCapture.getLogs(limit);
      
      res.json({ 
        logs,
        total: logs.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch console logs', message: error.message });
    }
  });

  // Server-sent events for real-time log streaming
  router.get('/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Send initial connection message with instance info
    const initialMessage = {
      type: 'connected',
      timestamp: new Date().toISOString(),
      instanceId: logStore.config?.instanceId,
      level: logStore.config?.level || 'unknown'
    };
    res.write(`data: ${JSON.stringify(initialMessage)}\n\n`);

    // Listen for new logs
    const onNewLog = (log) => {
      res.write(`data: ${JSON.stringify({ type: 'log', data: log })}\n\n`);
    };

    const onLogsCleared = () => {
      res.write(`data: ${JSON.stringify({ type: 'cleared', timestamp: new Date().toISOString() })}\n\n`);
    };

    logStore.on('newLog', onNewLog);
    logStore.on('logsCleared', onLogsCleared);

    // Cleanup on client disconnect
    req.on('close', () => {
      logStore.removeListener('newLog', onNewLog);
      logStore.removeListener('logsCleared', onLogsCleared);
    });
  });

  // Console stream endpoint for real-time console log streaming
  router.get('/console-stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Send initial connection message
    const initialMessage = {
      type: 'console-connected',
      timestamp: new Date().toISOString()
    };
    res.write(`data: ${JSON.stringify(initialMessage)}\n\n`);

    // Listen for new console logs
    const onNewConsoleLog = (log) => {
      res.write(`data: ${JSON.stringify({ type: 'console-log', data: log })}\n\n`);
    };

    const onConsoleCleared = () => {
      res.write(`data: ${JSON.stringify({ type: 'console-cleared', timestamp: new Date().toISOString() })}\n\n`);
    };

    consoleCapture.on('newConsoleLog', onNewConsoleLog);
    consoleCapture.on('consoleClear', onConsoleCleared);

    // Cleanup on client disconnect
    req.on('close', () => {
      consoleCapture.removeListener('newConsoleLog', onNewConsoleLog);
      consoleCapture.removeListener('consoleClear', onConsoleCleared);
    });
  });

  // Debug endpoints for route debugging
  router.get('/debug/route', (req, res) => {
    try {
      const route = req.query.route;
      if (!route) {
        return res.status(400).json({ error: 'Route parameter is required' });
      }

      // Get route-specific logs using available methods
      const routeLogs = logStore.getLogs({ route, limit: 50 });
      const metrics = logStore.getMetrics();
      const routeMetrics = {
        totalRequests: metrics.routes[route] || 0,
        route: route,
        averageResponseTime: metrics.averageResponseTime
      };

      res.json({
        route,
        metrics: routeMetrics,
        logs: routeLogs,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch route debug info', message: error.message });
    }
  });

  // Performance endpoint for route performance
  router.get('/performance/route', (req, res) => {
    try {
      const route = req.query.route;
      if (!route) {
        return res.status(400).json({ error: 'Route parameter is required' });
      }

      const metrics = logStore.getMetrics();
      const routeLogs = logStore.getLogs({ route, limit: 100 });
      
      // Calculate performance metrics
      const performance = {
        totalRequests: metrics.routes[route] || 0,
        averageResponseTime: metrics.averageResponseTime,
        errorRate: metrics.totalErrors / Math.max(metrics.totalRequests, 1) * 100,
        route: route
      };

      res.json({
        route,
        performance,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch route performance', message: error.message });
    }
  });

  // Export endpoint
  router.get('/export', (req, res) => {
    try {
      const format = req.query.format || 'json';
      const logs = logStore.getLogs({ limit: 1000 });

      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="logs.csv"');
        
        const csv = logs.map(log => 
          `${log.timestamp},${log.level},${log.message},${log.method},${log.url},${log.statusCode}`
        ).join('\n');
        
        res.send(`timestamp,level,message,method,url,statusCode\n${csv}`);
      } else {
        res.json({
          logs,
          total: logs.length,
          format: 'json',
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to export logs', message: error.message });
    }
  });

  return router;
} 