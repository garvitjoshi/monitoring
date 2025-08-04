import EventEmitter from 'events';
import os from 'os';

/**
 * Advanced Memory Manager for Monitoring Package
 * 
 * Features:
 * - Dynamic memory allocation based on system resources
 * - Automatic garbage collection
 * - Memory usage monitoring
 * - Adaptive sampling based on memory pressure
 * - Memory leak detection
 * - Performance optimization
 */
export class MemoryManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      // Memory thresholds
      heapThreshold: options.heapThreshold || 0.8, // 80% heap usage
      memoryThreshold: options.memoryThreshold || 0.9, // 90% total memory
      
      // Garbage collection settings
      gcInterval: options.gcInterval || 300000, // 5 minutes
      forceGC: options.forceGC ?? true,
      
      // Adaptive settings
      adaptiveSampling: options.adaptiveSampling ?? true,
      minSamplingRate: options.minSamplingRate || 0.01, // 1%
      maxSamplingRate: options.maxSamplingRate || 1.0, // 100%
      
      // Monitoring settings
      monitorInterval: options.monitorInterval || 30000, // 30 seconds
      leakDetection: options.leakDetection ?? true,
      
      ...options
    };
    
    this.metrics = {
      memoryUsage: [],
      gcEvents: [],
      samplingAdjustments: [],
      leakWarnings: []
    };
    
    this.isMonitoring = false;
    this.gcInterval = null;
    this.monitorInterval = null;
  }

  /**
   * Initialize memory manager
   */
  async initialize() {
    try {
      // console.log('🧠 Initializing Memory Manager...');
      
      // Start memory monitoring
      this.startMonitoring();
      
      // Start garbage collection scheduling
      this.startGarbageCollection();
      
      // console.log('✅ Memory Manager initialized');
      
    } catch (error) {
      console.error('❌ Failed to initialize Memory Manager:', error);
      throw error;
    }
  }

  /**
   * Get current memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    
    // Calculate heap limit (fallback to 8GB if not available)
    let heapLimit = usage.heapLimit;
    if (!heapLimit || heapLimit === 0) {
      const v8Flags = process.execArgv || [];
      const maxOldSpaceSize = v8Flags.find(arg => arg.includes('--max-old-space-size'));
      
      if (maxOldSpaceSize) {
        const sizeMatch = maxOldSpaceSize.match(/--max-old-space-size=(\d+)/);
        if (sizeMatch) {
          heapLimit = parseInt(sizeMatch[1]) * 1024 * 1024;
        }
      }
      
      if (!heapLimit || heapLimit === 0) {
        heapLimit = 8 * 1024 * 1024 * 1024; // 8GB default
      }
    }
    
    return {
      ...usage,
      heapLimit,
      heapUtilization: (usage.heapUsed / heapLimit) * 100,
      memoryUtilization: (usage.rss / os.totalmem()) * 100
    };
  }

  /**
   * Start memory monitoring
   */
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.monitorInterval = setInterval(() => {
      this.checkMemoryUsage();
    }, this.config.monitorInterval);
    
    console.log('📊 Memory monitoring started');
  }

  /**
   * Stop memory monitoring
   */
  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
    
    this.isMonitoring = false;
    console.log('📊 Memory monitoring stopped');
  }

  /**
   * Check memory usage and take action if needed
   */
  checkMemoryUsage() {
    const usage = this.getMemoryUsage();
    
    // Store metrics
    this.metrics.memoryUsage.push({
      ...usage,
      timestamp: Date.now()
    });
    
    // Keep only last 100 measurements
    if (this.metrics.memoryUsage.length > 100) {
      this.metrics.memoryUsage.shift();
    }
    
    // Check for high memory usage
    if (usage.heapUtilization > this.config.heapThreshold * 100) {
      this.handleHighMemoryUsage(usage);
    }
    
    // Check for memory leaks
    if (this.config.leakDetection) {
      this.detectMemoryLeaks();
    }
    
    // Emit memory update event
    this.emit('memoryUpdate', usage);
  }

  /**
   * Handle high memory usage
   */
  handleHighMemoryUsage(usage) {
    console.warn(`⚠️ High memory usage detected: ${usage.heapUtilization.toFixed(1)}%`);
    
    // Force garbage collection
    if (this.config.forceGC && global.gc) {
      console.log('🗑️ Forcing garbage collection...');
      global.gc();
      this.metrics.gcEvents.push({
        type: 'forced',
        timestamp: Date.now(),
        heapUsed: usage.heapUsed
      });
    }
    
    // Adjust sampling rate
    if (this.config.adaptiveSampling) {
      this.adjustSamplingRate(usage.heapUtilization);
    }
    
    // Emit warning
    this.emit('memoryWarning', {
      type: 'high_usage',
      usage,
      recommendations: this.getMemoryRecommendations(usage)
    });
  }

  /**
   * Adjust sampling rate based on memory pressure
   */
  adjustSamplingRate(heapUtilization) {
    const currentRate = this.getCurrentSamplingRate();
    let newRate = currentRate;
    
    if (heapUtilization > 90) {
      // Critical memory pressure - reduce sampling to minimum
      newRate = this.config.minSamplingRate;
    } else if (heapUtilization > 80) {
      // High memory pressure - reduce sampling by 50%
      newRate = Math.max(this.config.minSamplingRate, currentRate * 0.5);
    } else if (heapUtilization > 70) {
      // Moderate memory pressure - reduce sampling by 25%
      newRate = Math.max(this.config.minSamplingRate, currentRate * 0.75);
    } else if (heapUtilization < 50) {
      // Low memory pressure - increase sampling
      newRate = Math.min(this.config.maxSamplingRate, currentRate * 1.25);
    }
    
    if (newRate !== currentRate) {
      this.setSamplingRate(newRate);
      this.metrics.samplingAdjustments.push({
        from: currentRate,
        to: newRate,
        reason: 'memory_pressure',
        heapUtilization,
        timestamp: Date.now()
      });
      
      console.log(`📊 Sampling rate adjusted: ${(currentRate * 100).toFixed(1)}% → ${(newRate * 100).toFixed(1)}%`);
      this.emit('samplingRateChanged', { from: currentRate, to: newRate, reason: 'memory_pressure' });
    }
  }

  /**
   * Get current sampling rate (placeholder - should be implemented by LogStore)
   */
  getCurrentSamplingRate() {
    // This should be implemented to get the actual sampling rate from LogStore
    return 0.3; // Default 30%
  }

  /**
   * Set sampling rate (placeholder - should be implemented by LogStore)
   */
  setSamplingRate(rate) {
    // This should be implemented to set the sampling rate in LogStore
    console.log(`📊 Setting sampling rate to: ${(rate * 100).toFixed(1)}%`);
  }

  /**
   * Start garbage collection
   */
  startGarbageCollection() {
    if (this.gcInterval) return;
    
    this.gcInterval = setInterval(() => {
      if (global.gc) {
        const beforeGC = this.getMemoryUsage();
        global.gc();
        const afterGC = this.getMemoryUsage();
        
        const freed = beforeGC.heapUsed - afterGC.heapUsed;
        
        this.metrics.gcEvents.push({
          type: 'scheduled',
          timestamp: Date.now(),
          freed: freed,
          beforeGC: beforeGC.heapUsed,
          afterGC: afterGC.heapUsed
        });
        
        if (freed > 1024 * 1024) { // More than 1MB freed
          console.log(`🗑️ Garbage collection freed ${this.formatBytes(freed)}`);
        }
      }
    }, this.config.gcInterval);
    
    console.log('🗑️ Scheduled garbage collection started');
  }

  /**
   * Stop garbage collection
   */
  stopGarbageCollection() {
    if (this.gcInterval) {
      clearInterval(this.gcInterval);
      this.gcInterval = null;
    }
  }

  /**
   * Setup memory leak detection
   */
  setupLeakDetection() {
    const checkInterval = 60000; // 1 minute
    let lastUsage = this.getMemoryUsage();
    
    setInterval(() => {
      const currentUsage = this.getMemoryUsage();
      const timeDiff = Date.now() - (lastUsage.timestamp || Date.now());
      
      // Check for continuous memory growth over 5 minutes
      if (timeDiff > 300000) { // 5 minutes
        const growthRate = (currentUsage.heapUsed - lastUsage.heapUsed) / timeDiff;
        
        if (growthRate > 1024 * 1024 / 60000) { // More than 1MB per minute
          this.metrics.leakWarnings.push({
            type: 'memory_growth',
            growthRate,
            timestamp: Date.now(),
            usage: currentUsage
          });
          
          console.warn(`🚨 Potential memory leak detected: ${this.formatBytes(growthRate * 60000)}/minute`);
          this.emit('memoryLeak', { growthRate, usage: currentUsage });
        }
      }
      
      lastUsage = currentUsage;
    }, checkInterval);
  }

  /**
   * Detect memory leaks
   */
  detectMemoryLeaks() {
    if (this.metrics.memoryUsage.length < 10) return;
    
    const recent = this.metrics.memoryUsage.slice(-10);
    const first = recent[0];
    const last = recent[recent.length - 1];
    
    const growthRate = (last.heapUsed - first.heapUsed) / (last.timestamp - first.timestamp);
    
    if (growthRate > 1024 * 1024 / 60000) { // More than 1MB per minute
      console.warn(`🚨 Memory leak detected: ${this.formatBytes(growthRate * 60000)}/minute`);
      this.emit('memoryLeak', { growthRate, usage: last });
    }
  }

  /**
   * Get memory recommendations
   */
  getMemoryRecommendations(usage) {
    const recommendations = [];
    
    if (usage.heapUtilization > 90) {
      recommendations.push({
        severity: 'critical',
        message: 'Memory usage is critical. Consider restarting the application.',
        action: 'restart_application'
      });
    } else if (usage.heapUtilization > 80) {
      recommendations.push({
        severity: 'high',
        message: 'Memory usage is high. Consider reducing log retention or enabling compression.',
        action: 'reduce_log_retention'
      });
    } else if (usage.heapUtilization > 70) {
      recommendations.push({
        severity: 'medium',
        message: 'Memory usage is elevated. Consider optimizing log storage.',
        action: 'optimize_storage'
      });
    }
    
    return recommendations;
  }

  /**
   * Get memory statistics
   */
  getMemoryStats() {
    const current = this.getMemoryUsage();
    const recent = this.metrics.memoryUsage.slice(-10);
    
    return {
      current,
      average: recent.length > 0 ? {
        heapUsed: recent.reduce((sum, m) => sum + m.heapUsed, 0) / recent.length,
        heapUtilization: recent.reduce((sum, m) => sum + m.heapUtilization, 0) / recent.length
      } : null,
      gcEvents: this.metrics.gcEvents.length,
      samplingAdjustments: this.metrics.samplingAdjustments.length,
      leakWarnings: this.metrics.leakWarnings.length,
      recommendations: this.getMemoryRecommendations(current)
    };
  }

  /**
   * Format bytes to human readable format
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Shutdown memory manager
   */
  async shutdown() {
    console.log('🛑 Shutting down Memory Manager...');
    
    this.stopMonitoring();
    this.stopGarbageCollection();
    
    console.log('✅ Memory Manager shut down');
    this.emit('shutdown');
  }
}

export default MemoryManager; 