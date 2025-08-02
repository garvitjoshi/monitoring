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
   * Called when a new log entry is added
   */
  onNewLog(logEntry) {
    if (!this.enabled) return;

    try {
      // Check for errors
      this.checkForErrors(logEntry);
      
      // Check for slow response times
      this.checkForSlowResponseTimes(logEntry);
      
      // Check for anomalies
      this.checkForAnomalies(logEntry);
      
      // Update counters
      this.updateCounters(logEntry);
      
    } catch (error) {
      console.error('❌ [AlertingPlugin] Error processing log:', error);
    }
  }

  /**
   * Check for error-based alerts
   */
  checkForErrors(logEntry) {
    if (logEntry.statusCode >= 400) {
      const errorKey = `${logEntry.statusCode}:${logEntry.path || logEntry.url}`;
      const currentCount = this.errorCounts.get(errorKey) || 0;
      this.errorCounts.set(errorKey, currentCount + 1);

      // Check if error rate is high
      const totalRequests = this.getTotalRequests();
      const errorRate = totalRequests > 0 ? currentCount / totalRequests : 0;

      if (errorRate > this.config.errorRateThreshold) {
        this.sendAlert({
          type: 'error_rate',
          severity: 'high',
          message: `High error rate detected: ${(errorRate * 100).toFixed(1)}% for ${errorKey}`,
          data: {
            errorKey,
            errorRate,
            threshold: this.config.errorRateThreshold,
            count: currentCount + 1,
            totalRequests
          }
        });
      }
    }
  }

  /**
   * Check for slow response time alerts
   */
  checkForSlowResponseTimes(logEntry) {
    if (logEntry.responseTime && logEntry.responseTime > this.config.responseTimeThreshold) {
      this.sendAlert({
        type: 'slow_response',
        severity: 'medium',
        message: `Slow response time detected: ${logEntry.responseTime}ms for ${logEntry.path || logEntry.url}`,
        data: {
          responseTime: logEntry.responseTime,
          threshold: this.config.responseTimeThreshold,
          path: logEntry.path || logEntry.url,
          method: logEntry.method
        }
      });
    }
  }

  /**
   * Check for anomalies
   */
  checkForAnomalies(logEntry) {
    // Check for unusual patterns
    const now = Date.now();
    const minuteKey = Math.floor(now / 60000);
    
    const currentCount = this.responseTimeCounts.get(minuteKey) || 0;
    this.responseTimeCounts.set(minuteKey, currentCount + 1);

    // Alert if request rate is unusually high
    if (currentCount > 1000) { // More than 1000 requests per minute
      this.sendAlert({
        type: 'high_traffic',
        severity: 'medium',
        message: `High traffic detected: ${currentCount + 1} requests in the last minute`,
        data: {
          requestCount: currentCount + 1,
          timeWindow: '1 minute'
        }
      });
    }
  }

  /**
   * Update counters
   */
  updateCounters(logEntry) {
    const now = Date.now();
    const hourKey = Math.floor(now / 3600000);
    
    // Update hourly alert count
    const currentHourCount = this.alertCounts.get(hourKey) || 0;
    this.alertCounts.set(hourKey, currentHourCount);
  }

  /**
   * Send an alert
   */
  sendAlert(alert) {
    const now = Date.now();
    const alertKey = `${alert.type}:${alert.data?.errorKey || alert.data?.path || 'general'}`;
    
    // Check cooldown
    const lastAlert = this.lastAlertTime.get(alertKey);
    if (lastAlert && (now - lastAlert) < this.config.alertCooldown) {
      return; // Still in cooldown
    }

    // Check hourly limit
    const hourKey = Math.floor(now / 3600000);
    const hourlyCount = this.alertCounts.get(hourKey) || 0;
    if (hourlyCount >= this.config.maxAlertsPerHour) {
      return; // Hourly limit reached
    }

    // Add timestamp and ID
    const fullAlert = {
      ...alert,
      id: `alert_${now}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      plugin: this.name
    };

    // Store alert
    this.alerts.push(fullAlert);
    this.lastAlertTime.set(alertKey, now);
    this.alertCounts.set(hourKey, hourlyCount + 1);

    // Emit alert event
    this.emit('alert', fullAlert);
    
    // Log alert
    console.log(`🚨 [AlertingPlugin] ${alert.severity.toUpperCase()}: ${alert.message}`);
    
    // Send to cluster if available
    if (this.cluster) {
      this.cluster.broadcastAlert(fullAlert);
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