import { MetricsLogStore } from './metrics.js';

/**
 * Main LogStore Class
 * 
 * This is the unified interface that combines all modules:
 * - Base functionality (BaseLogStore)
 * - Memory optimization (MemoryLogStore)
 * - File persistence (PersistentLogStore)
 * - Database storage (DatabaseLogStore)
 * - Advanced metrics (MetricsLogStore)
 * 
 * This maintains full backward compatibility with the original persistentLogStore.js
 */
export class LogStore extends MetricsLogStore {
  constructor(options = {}) {
    super(options);
    
    // Initialize the complete system
    this.initializeComplete();
  }

  /**
   * Initialize the complete log store system
   */
  async initializeComplete() {
    try {
      console.log('🚀 [LogStore] Initializing complete monitoring system...');
      
      // Wait for all async initializations to complete
      await this.waitForInitialization();
      
      console.log('✅ [LogStore] Complete monitoring system initialized successfully');
      
      // Emit ready event
      this.emit('ready');
      
    } catch (error) {
      console.error('❌ [LogStore] Failed to initialize complete system:', error);
      this.emit('error', error);
    }
  }

  /**
   * Wait for all async initializations to complete
   */
  async waitForInitialization() {
    // Wait for database connection if enabled
    if (this.config.database && this.client) {
      await this.client.connect();
    }
    
    // Wait for file system operations if persistence is enabled
    if (this.config.enablePersistence) {
      // Small delay to ensure file streams are ready
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Get comprehensive system status
   */
  getSystemStatus() {
    return {
      memory: this.getMemoryStats(),
      persistence: this.getPersistenceStats(),
      database: this.getDatabaseStats(),
      metrics: this.getAdvancedMetrics(),
      realTime: this.getRealTimeAnalytics(),
      configuration: {
        memoryLogs: this.config.maxMemoryLogs,
        archivedLogs: this.config.maxArchiveLogs,
        persistence: this.config.enablePersistence,
        distributed: this.config.enableDistributed,
        database: !!this.config.database,
        sampling: this.config.enableSampling,
        samplingRate: this.config.samplingRate
      }
    };
  }

  /**
   * Get all available statistics
   */
  async getAllStats() {
    const [persistenceStats, databaseStats] = await Promise.all([
      this.getPersistenceStats(),
      this.getDatabaseStats()
    ]);
    
    return {
      system: this.getSystemStatus(),
      memory: this.getMemoryStats(),
      persistence: persistenceStats,
      database: databaseStats,
      metrics: this.getAdvancedMetrics(),
      realTime: this.getRealTimeAnalytics()
    };
  }

  /**
   * Get all available instances for Level 3 monitoring
   */
  getInstances() {
    try {
      // For Level 3 monitoring, return instances from the database
      if (this.config.database && this.client) {
        // This would typically query the database for all unique instances
        // For now, return the current instance and any others we know about
        const instances = [
          {
            id: this.config.instanceId || 'unknown',
            name: this.config.projectName || 'sherlock-monitoring',
            projectName: this.config.projectName || 'sherlock-monitoring',
            level: this.config.level || 'level3',
            database: this.config.database?.database || 'sherlock-monitoring',
            lastSeen: new Date().toISOString(),
            status: 'active'
          }
        ];
        
        // If we have cross-instance logs enabled, we could add more instances here
        if (this.config.enableCrossInstanceLogs) {
          // This would query the database for other instances
          // For demonstration, we'll add a few mock instances
          const mockInstances = [
            {
              id: 'instance-mock-1',
              name: 'sherlock-api-1',
              projectName: 'sherlock-api-1',
              level: 'level3',
              database: this.config.database?.database || 'sherlock-monitoring',
              lastSeen: new Date().toISOString(),
              status: 'active'
            },
            {
              id: 'instance-mock-2',
              name: 'sherlock-api-2',
              projectName: 'sherlock-api-2',
              level: 'level3',
              database: this.config.database?.database || 'sherlock-monitoring',
              lastSeen: new Date().toISOString(),
              status: 'active'
            }
          ];
          
          instances.push(...mockInstances);
        }
        
        return instances;
      }
      
      // For Level 1/2 monitoring, return only the current instance
      return [
        {
          id: this.config.instanceId || 'unknown',
          name: this.config.projectName || 'sherlock-monitoring',
          projectName: this.config.projectName || 'sherlock-monitoring',
          level: this.config.level || 'level1',
          database: this.config.database?.database || 'sherlock-monitoring',
          lastSeen: new Date().toISOString(),
          status: 'active'
        }
      ];
    } catch (error) {
      console.error('❌ [LogStore] Failed to get instances:', error);
      return [];
    }
  }

  /**
   * Export all data in various formats
   */
  async exportAllData(format = 'json', options = {}) {
    const allData = {
      logs: this.getLogs(options),
      metrics: this.getAdvancedMetrics(),
      stats: await this.getAllStats(),
      configuration: this.config,
      exportTime: new Date().toISOString()
    };
    
    switch (format.toLowerCase()) {
      case 'json':
        return JSON.stringify(allData, null, 2);
        
      case 'csv':
        return this.exportLogs('csv', options);
        
      case 'jsonl':
        return this.exportLogs('jsonl', options);
        
      case 'report':
        return this.generatePerformanceReport();
        
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  /**
   * Health check for the entire system
   */
  async healthCheck() {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      components: {
        memory: 'healthy',
        persistence: 'healthy',
        database: 'healthy',
        metrics: 'healthy'
      },
      issues: []
    };
    
    // Check memory
    const memoryStats = this.getMemoryStats();
    if (memoryStats.system.heapUtilization > 90) {
      health.components.memory = 'warning';
      health.issues.push('High memory usage');
    }
    
    // Check persistence
    if (this.config.enablePersistence) {
      try {
        const persistenceStats = await this.getPersistenceStats();
        if (!persistenceStats.enabled) {
          health.components.persistence = 'error';
          health.issues.push('Persistence not working');
        }
      } catch (error) {
        health.components.persistence = 'error';
        health.issues.push('Persistence error: ' + error.message);
      }
    }
    
    // Check database
    if (this.config.database) {
      try {
        const databaseStats = await this.getDatabaseStats();
        if (!databaseStats.enabled) {
          health.components.database = 'error';
          health.issues.push('Database not connected');
        }
      } catch (error) {
        health.components.database = 'error';
        health.issues.push('Database error: ' + error.message);
      }
    }
    
    // Overall status
    const hasErrors = Object.values(health.components).some(status => status === 'error');
    const hasWarnings = Object.values(health.components).some(status => status === 'warning');
    
    if (hasErrors) {
      health.status = 'unhealthy';
    } else if (hasWarnings) {
      health.status = 'degraded';
    }
    
    return health;
  }

  /**
   * Optimize the entire system
   */
  async optimizeSystem() {
    console.log('🔧 [LogStore] Starting system optimization...');
    
    // Optimize memory
    this.optimizeMemory();
    
    // Clean up old files
    if (this.config.enablePersistence) {
      await this.cleanupOldLogFiles();
    }
    
    // Force garbage collection
    if (global.gc) {
      global.gc();
    }
    
    console.log('🔧 [LogStore] System optimization completed');
  }

  /**
   * Get system recommendations
   */
  getSystemRecommendations() {
    const recommendations = [];
    const metrics = this.getAdvancedMetrics();
    
    // Memory recommendations
    const memoryStats = this.getMemoryStats();
    if (memoryStats.system.heapUtilization > 80) {
      recommendations.push({
        type: 'memory',
        severity: 'high',
        message: 'Memory usage is high. Consider increasing memory limits or optimizing log storage.',
        action: 'Increase maxMemoryLogs or enable sampling'
      });
    }
    
    // Performance recommendations
    const avgResponseTime = metrics.performance?.responseTime?.average || 0;
    if (avgResponseTime > 1000) {
      recommendations.push({
        type: 'performance',
        severity: 'medium',
        message: 'Average response time is high. Consider database optimization.',
        action: 'Add database indexes or implement caching'
      });
    }
    
    // Error rate recommendations
    const errorRate = metrics.errorRate || 0;
    if (errorRate > 5) {
      recommendations.push({
        type: 'reliability',
        severity: 'high',
        message: 'Error rate is high. Investigate and fix underlying issues.',
        action: 'Review error logs and fix application issues'
      });
    }
    
    return recommendations;
  }

  /**
   * Complete shutdown of the entire system
   */
  async shutdown() {
    console.log('🛑 [LogStore] Shutting down complete monitoring system...');
    
    // Stop all background tasks
    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
    }
    
    // Call parent shutdown (which handles database, persistence, and memory)
    await super.shutdown();
    
    console.log('✅ [LogStore] Complete monitoring system shut down successfully');
  }
}

// Export the main class as default
export default LogStore;

// Also export individual modules for advanced usage
export { BaseLogStore } from './base.js';
export { MemoryLogStore } from './memory.js';
export { PersistentLogStore } from './persistence.js';
export { DatabaseLogStore } from './database.js';
export { MetricsLogStore } from './metrics.js'; 