/**
 * Smart Sampling System
 * 
 * Dynamically adjusts sampling rates based on:
 * - Traffic volume
 * - System load
 * - Error rates
 * - Performance metrics
 * - Memory usage
 */
export class SmartSampling {
  constructor(options = {}) {
    this.config = {
      // Base sampling rate
      baseSamplingRate: options.baseSamplingRate || 0.1, // 10%
      
      // Traffic thresholds
      lowTrafficThreshold: options.lowTrafficThreshold || 100, // requests per minute
      highTrafficThreshold: options.highTrafficThreshold || 1000, // requests per minute
      criticalTrafficThreshold: options.criticalTrafficThreshold || 5000, // requests per minute
      
      // System load thresholds
      lowLoadThreshold: options.lowLoadThreshold || 0.5, // CPU usage
      highLoadThreshold: options.highLoadThreshold || 0.8, // CPU usage
      criticalLoadThreshold: options.criticalLoadThreshold || 0.95, // CPU usage
      
      // Memory thresholds
      lowMemoryThreshold: options.lowMemoryThreshold || 0.6, // Memory usage
      highMemoryThreshold: options.highMemoryThreshold || 0.8, // Memory usage
      criticalMemoryThreshold: options.criticalMemoryThreshold || 0.95, // Memory usage
      
      // Error rate thresholds
      lowErrorThreshold: options.lowErrorThreshold || 0.01, // 1%
      highErrorThreshold: options.highErrorThreshold || 0.05, // 5%
      criticalErrorThreshold: options.criticalErrorThreshold || 0.1, // 10%
      
      // Sampling rate adjustments
      minSamplingRate: options.minSamplingRate || 0.01, // 1%
      maxSamplingRate: options.maxSamplingRate || 1.0, // 100%
      
      // Update interval
      updateInterval: options.updateInterval || 60000, // 1 minute
      
      ...options
    };

    // Current state
    this.currentSamplingRate = this.config.baseSamplingRate;
    this.trafficCount = 0;
    this.errorCount = 0;
    this.lastUpdate = Date.now();
    
    // Metrics tracking
    this.metrics = {
      trafficRate: 0,
      errorRate: 0,
      cpuUsage: 0,
      memoryUsage: 0,
      responseTime: 0
    };

    // Start monitoring
    this.startMonitoring();
  }

  /**
   * Start monitoring system metrics
   */
  startMonitoring() {
    this.monitoringInterval = setInterval(() => {
      this.updateMetrics();
      this.adjustSamplingRate();
    }, this.config.updateInterval);
  }

  /**
   * Update system metrics
   */
  updateMetrics() {
    const now = Date.now();
    const timeDiff = (now - this.lastUpdate) / 1000; // seconds

    // Calculate traffic rate (requests per minute)
    this.metrics.trafficRate = (this.trafficCount / timeDiff) * 60;
    
    // Calculate error rate
    this.metrics.errorRate = this.trafficCount > 0 ? this.errorCount / this.trafficCount : 0;
    
    // Get system metrics
    this.metrics.cpuUsage = this.getCPUUsage();
    this.metrics.memoryUsage = this.getMemoryUsage();
    this.metrics.responseTime = this.getAverageResponseTime();

    // Reset counters
    this.trafficCount = 0;
    this.errorCount = 0;
    this.lastUpdate = now;

    console.log(`📊 [SmartSampling] Metrics:`, {
      trafficRate: `${this.metrics.trafficRate.toFixed(1)} req/min`,
      errorRate: `${(this.metrics.errorRate * 100).toFixed(2)}%`,
      cpuUsage: `${(this.metrics.cpuUsage * 100).toFixed(1)}%`,
      memoryUsage: `${(this.metrics.memoryUsage * 100).toFixed(1)}%`,
      samplingRate: `${(this.currentSamplingRate * 100).toFixed(1)}%`
    });
  }

  /**
   * Adjust sampling rate based on metrics
   */
  adjustSamplingRate() {
    let newRate = this.config.baseSamplingRate;
    let reason = 'base rate';

    // Adjust based on traffic volume
    if (this.metrics.trafficRate >= this.config.criticalTrafficThreshold) {
      newRate = this.config.minSamplingRate;
      reason = 'critical traffic';
    } else if (this.metrics.trafficRate >= this.config.highTrafficThreshold) {
      newRate = this.config.baseSamplingRate * 0.5;
      reason = 'high traffic';
    } else if (this.metrics.trafficRate <= this.config.lowTrafficThreshold) {
      newRate = this.config.maxSamplingRate;
      reason = 'low traffic';
    }

    // Adjust based on system load
    if (this.metrics.cpuUsage >= this.config.criticalLoadThreshold) {
      newRate = Math.min(newRate, this.config.minSamplingRate);
      reason = 'critical CPU load';
    } else if (this.metrics.cpuUsage >= this.config.highLoadThreshold) {
      newRate = Math.min(newRate, this.config.baseSamplingRate * 0.3);
      reason = 'high CPU load';
    }

    // Adjust based on memory usage
    if (this.metrics.memoryUsage >= this.config.criticalMemoryThreshold) {
      newRate = Math.min(newRate, this.config.minSamplingRate);
      reason = 'critical memory usage';
    } else if (this.metrics.memoryUsage >= this.config.highMemoryThreshold) {
      newRate = Math.min(newRate, this.config.baseSamplingRate * 0.5);
      reason = 'high memory usage';
    }

    // Adjust based on error rate
    if (this.metrics.errorRate >= this.config.criticalErrorThreshold) {
      newRate = this.config.maxSamplingRate; // Sample more to capture errors
      reason = 'critical error rate';
    } else if (this.metrics.errorRate >= this.config.highErrorThreshold) {
      newRate = Math.max(newRate, this.config.baseSamplingRate * 2);
      reason = 'high error rate';
    }

    // Ensure rate is within bounds
    newRate = Math.max(this.config.minSamplingRate, Math.min(this.config.maxSamplingRate, newRate));

    // Update rate if changed
    if (Math.abs(newRate - this.currentSamplingRate) > 0.01) {
      const oldRate = this.currentSamplingRate;
      this.currentSamplingRate = newRate;
      
      console.log(`🔄 [SmartSampling] Rate adjusted: ${(oldRate * 100).toFixed(1)}% → ${(newRate * 100).toFixed(1)}% (${reason})`);
    }
  }

  /**
   * Check if log should be sampled
   */
  shouldSample(logEntry) {
    // Always sample errors regardless of rate
    if (logEntry.level === 'error' || logEntry.statusCode >= 400) {
      this.errorCount++;
      return true;
    }

    // Count traffic
    this.trafficCount++;

    // Apply sampling
    return Math.random() < this.currentSamplingRate;
  }

  /**
   * Get current sampling rate
   */
  getSamplingRate() {
    return this.currentSamplingRate;
  }

  /**
   * Get sampling statistics
   */
  getSamplingStats() {
    return {
      currentRate: this.currentSamplingRate,
      baseRate: this.config.baseSamplingRate,
      minRate: this.config.minSamplingRate,
      maxRate: this.config.maxSamplingRate,
      metrics: { ...this.metrics },
      lastUpdate: this.lastUpdate
    };
  }

  /**
   * Get CPU usage (simplified)
   */
  getCPUUsage() {
    const usage = process.cpuUsage();
    const totalUsage = usage.user + usage.system;
    return Math.min(totalUsage / 1000000, 1); // Normalize to 0-1
  }

  /**
   * Get memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    return usage.heapUsed / usage.heapTotal;
  }

  /**
   * Get average response time (placeholder)
   */
  getAverageResponseTime() {
    // This would be implemented with actual response time tracking
    return 0;
  }

  /**
   * Stop monitoring
   */
  stop() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }
}

export default SmartSampling; 