import { BaseLogStore } from './base.js';

/**
 * Memory LogStore Module
 * 
 * Handles in-memory log operations with:
 * - Optimized memory management
 * - Garbage collection
 * - Memory pooling
 * - Tiered storage (memory + archive)
 */
export class MemoryLogStore extends BaseLogStore {
  constructor(options = {}) {
    super(options);
    
    // Memory optimization settings
    this.memoryPool = [];
    this.poolSize = options.memoryPoolSize || 1000;
    this.gcInterval = options.gcInterval || 60000; // 1 minute
    this.gcThreshold = options.gcThreshold || 0.95; // 95% memory usage (increased to reduce frequent GC)
    
    // Initialize memory pool
    this.initializeMemoryPool();
    
    // Start garbage collection
    this.startGarbageCollection();
  }

  /**
   * Initialize memory pool for better performance
   */
  initializeMemoryPool() {
    for (let i = 0; i < this.poolSize; i++) {
      this.memoryPool.push({
        level: '',
        message: '',
        timestamp: '',
        method: '',
        url: '',
        path: '',
        statusCode: 0,
        responseTime: 0,
        instanceId: '',
        source: ''
      });
    }
  }

  /**
   * Get an object from the memory pool
   */
  getFromPool() {
    return this.memoryPool.pop() || {};
  }

  /**
   * Return an object to the memory pool
   */
  returnToPool(obj) {
    if (this.memoryPool.length < this.poolSize) {
      // Reset object properties
      Object.keys(obj).forEach(key => {
        if (typeof obj[key] === 'string') obj[key] = '';
        else if (typeof obj[key] === 'number') obj[key] = 0;
        else obj[key] = null;
      });
      this.memoryPool.push(obj);
    }
  }

  /**
   * Start garbage collection process
   */
  startGarbageCollection() {
    setInterval(() => {
      this.performGarbageCollection();
    }, this.gcInterval);
  }

  /**
   * Perform garbage collection
   */
  performGarbageCollection() {
    const memoryUsage = process.memoryUsage();
    const heapUsed = memoryUsage.heapUsed;
    const heapTotal = memoryUsage.heapTotal;
    const usageRatio = heapUsed / heapTotal;

    if (usageRatio > this.gcThreshold) {
      console.log(`🧹 [GC] Memory usage high (${(usageRatio * 100).toFixed(1)}%), cleaning up...`);
      
      // Clean up old logs
      this.cleanupOldLogs();
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
        console.log(`🧹 [GC] Garbage collection completed`);
      }
    }
  }

  /**
   * Clean up old logs to free memory
   */
  cleanupOldLogs() {
    const cutoffTime = Date.now() - (24 * 60 * 60 * 1000); // 24 hours ago
    
    // Clean memory logs
    this.memoryLogs = this.memoryLogs.filter(log => {
      const logTime = new Date(log.timestamp).getTime();
      if (logTime < cutoffTime) {
        this.returnToPool(log);
        return false;
      }
      return true;
    });

    // Clean archived logs
    this.archivedLogs = this.archivedLogs.filter(log => {
      const logTime = new Date(log.timestamp).getTime();
      if (logTime < cutoffTime) {
        this.returnToPool(log);
        return false;
      }
      return true;
    });

    console.log(`🧹 [GC] Cleaned up old logs, memory logs: ${this.memoryLogs.length}, archived: ${this.archivedLogs.length}`);
  }

  /**
   * Override addLog to use memory pool
   */
  addLog(logEntry) {
    // Apply sampling for high-traffic scenarios
    if (this.config.enableSampling && Math.random() > this.config.samplingRate) {
      if (Math.random() < 0.01) {
        console.log(`📊 [Sampling] Skipped log: ${logEntry.method} ${logEntry.url} (${(this.config.samplingRate * 100).toFixed(0)}% sampling active)`);
      }
      return;
    }

    // Get object from pool or create new one
    const poolObject = this.getFromPool();
    const enhancedLogEntry = {
      ...poolObject,
      ...logEntry,
      instanceId: this.config.instanceId,
      persistent: this.config.enablePersistence
    };

    // Add to memory (hot storage)
    this.memoryLogs.unshift(enhancedLogEntry);
    
    // Maintain memory limits with tiered storage
    if (this.memoryLogs.length > this.config.maxMemoryLogs) {
      const oldLog = this.memoryLogs.pop();
      
      // Move to archive instead of discarding
      this.archivedLogs.unshift(oldLog);
      if (this.archivedLogs.length > this.config.maxArchiveLogs) {
        const discardedLog = this.archivedLogs.pop();
        this.returnToPool(discardedLog);
      }
    }
    
    // Update metrics
    this.updateMetrics(enhancedLogEntry);
    
    // Emit for real-time updates
    this.emit('newLog', enhancedLogEntry);
  }

  /**
   * Get memory statistics
   */
  getMemoryStats() {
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
    
    return {
      memoryPool: {
        size: this.memoryPool.length,
        capacity: this.poolSize,
        utilization: ((this.poolSize - this.memoryPool.length) / this.poolSize * 100).toFixed(1)
      },
      logs: {
        memory: this.memoryLogs.length,
        archived: this.archivedLogs.length,
        total: this.memoryLogs.length + this.archivedLogs.length
      },
      system: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        heapLimit: heapLimit,
        heapUtilization: (memoryUsage.heapUsed / heapLimit * 100).toFixed(1),
        external: memoryUsage.external,
        rss: memoryUsage.rss
      }
    };
  }

  /**
   * Optimize memory usage
   */
  optimizeMemory() {
    console.log('🔧 [Memory] Optimizing memory usage...');
    
    // Clean up old logs
    this.cleanupOldLogs();
    
    // Compact memory pool
    if (this.memoryPool.length > this.poolSize * 0.5) {
      this.memoryPool = this.memoryPool.slice(0, this.poolSize);
    }
    
    // Force garbage collection
    if (global.gc) {
      global.gc();
    }
    
    const stats = this.getMemoryStats();
    console.log(`🔧 [Memory] Optimization complete - Heap: ${stats.system.heapUtilization}%, Pool: ${stats.memoryPool.utilization}%`);
  }

  /**
   * Override shutdown to clean up memory
   */
  async shutdown() {
    console.log('🛑 Memory LogStore shutting down...');
    
    // Clean up memory
    this.memoryLogs = [];
    this.archivedLogs = [];
    this.memoryPool = [];
    
    // Force garbage collection
    if (global.gc) {
      global.gc();
    }
    
    this.emit('shutdown');
  }
} 