import { BasePlugin } from './base.js';

/**
 * Alerting Plugin
 * 
 * Monitors logs and sends alerts for:
 * - High error rates
 * - Slow response times
 * - Anomalous patterns
 * - System health issues
 */
export class AlertingPlugin extends BasePlugin {
  constructor(options = {}) {
    super('alerting', {
      version: '1.0.0',
      description: 'Monitors logs and sends alerts for errors and anomalies',
      author: 'Sherlock Team',
      ...options
    });

    // Alert configuration
    this.config = {
      errorRateThreshold: options.errorRateThreshold || 0.05, // 5%
      responseTimeThreshold: options.responseTimeThreshold || 2000, // 2 seconds
      alertCooldown: options.alertCooldown || 300000, // 5 minutes
      maxAlertsPerHour: options.maxAlertsPerHour || 10,
      ...options.config
    };

    // Alert tracking
    this.alerts = [];
    this.lastAlertTime = new Map();
    this.alertCounts = new Map();
    this.errorCounts = new Map();
    this.responseTimeCounts = new Map();
  }

  /**
   * Process new log entry for alerting
   */
  onNewLog(logEntry) {
    try {
      // Check for error conditions
      this.checkErrorConditions(logEntry);
      
      // Check for performance conditions
      this.checkPerformanceConditions(logEntry);
      
      // Check for security conditions
      this.checkSecurityConditions(logEntry);
      
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error processing log:', error);
    }
  }

  /**
   * Check for error conditions
   */
  checkErrorConditions(logEntry) {
    try {
      // Check for high error rate
      if (logEntry.statusCode >= 400) {
        this.errorCount++;
        const errorRate = this.errorCount / this.totalCount;
        
        if (errorRate > this.config.errorRateThreshold) {
          this.createAlert('high_error_rate', `High error rate detected: ${(errorRate * 100).toFixed(1)}%`);
        }
      }
      
      this.totalCount++;
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error checking error conditions:', error);
    }
  }

  /**
   * Check for performance conditions
   */
  checkPerformanceConditions(logEntry) {
    try {
      // Check for slow response times
      if (logEntry.responseTime > this.config.slowResponseThreshold) {
        this.createAlert('slow_response', `Slow response time: ${logEntry.responseTime}ms`);
      }
      
      // Check for memory usage
      const memoryUsage = process.memoryUsage();
      const heapUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
      
      if (heapUsagePercent > this.config.memoryThreshold) {
        this.createAlert('high_memory_usage', `High memory usage: ${heapUsagePercent.toFixed(1)}%`);
      }
      
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error checking performance conditions:', error);
    }
  }

  /**
   * Check for security conditions
   */
  checkSecurityConditions(logEntry) {
    try {
      // Check for suspicious IP addresses
      if (logEntry.ip && this.isSuspiciousIP(logEntry.ip)) {
        this.createAlert('suspicious_ip', `Suspicious IP detected: ${logEntry.ip}`);
      }
      
      // Check for unusual user agents
      if (logEntry.userAgent && this.isUnusualUserAgent(logEntry.userAgent)) {
        this.createAlert('unusual_user_agent', `Unusual user agent: ${logEntry.userAgent}`);
      }
      
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error checking security conditions:', error);
    }
  }

  /**
   * Create and emit an alert
   */
  createAlert(type, message) {
    try {
      const alert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: type,
        message: message,
        severity: this.getSeverity(type),
        timestamp: new Date().toISOString(),
        source: 'alerting_plugin'
      };
      
      this.alerts.push(alert);
      
      // Keep only recent alerts
      if (this.alerts.length > this.config.maxAlerts) {
        this.alerts = this.alerts.slice(-this.config.maxAlerts);
      }
      
      this.emit('alert', alert);
      
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error creating alert:', error);
    }
  }

  /**
   * Get total requests for error rate calculation
   */
  getTotalRequests() {
    if (!this.logStore) return 0;
    
    const metrics = this.logStore.getMetrics();
    return metrics.totalRequests || 0;
  }

  /**
   * Get recent alerts
   */
  getRecentAlerts(limit = 50) {
    return this.alerts
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  }

  /**
   * Clear old alerts
   */
  clearOldAlerts(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    const cutoff = Date.now() - maxAge;
    this.alerts = this.alerts.filter(alert => 
      new Date(alert.timestamp).getTime() > cutoff
    );
  }

  /**
   * Get alert statistics
   */
  getAlertStats() {
    const now = Date.now();
    const hourKey = Math.floor(now / 3600000);
    
    return {
      totalAlerts: this.alerts.length,
      alertsThisHour: this.alertCounts.get(hourKey) || 0,
      errorCounts: Object.fromEntries(this.errorCounts),
      responseTimeCounts: Object.fromEntries(this.responseTimeCounts),
      lastAlertTime: Object.fromEntries(this.lastAlertTime),
      config: this.config
    };
  }

  /**
   * Override getStatus to include alert information
   */
  getStatus() {
    return {
      ...super.getStatus(),
      alerts: {
        total: this.alerts.length,
        recent: this.getRecentAlerts(10).length,
        stats: this.getAlertStats()
      }
    };
  }
} 