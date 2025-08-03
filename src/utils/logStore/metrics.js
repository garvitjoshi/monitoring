import { DatabaseLogStore } from './database.js';

/**
 * Metrics LogStore Module
 * 
 * Handles advanced analytics and metrics with:
 * - Real-time metrics calculation
 * - Performance analytics
 * - Business intelligence
 * - Anomaly detection
 */
export class MetricsLogStore extends DatabaseLogStore {
  constructor(options = {}) {
    super(options);
    
    // Metrics calculation settings
    this.metricsInterval = options.metricsInterval || 30000; // 30 seconds
    this.anomalyThreshold = options.anomalyThreshold || 2.0; // 2 standard deviations
    
    // Advanced metrics storage
    this.performanceMetrics = new Map();
    this.businessMetrics = new Map();
    this.anomalyDetector = new Map();
    
    // Start metrics calculation
    this.startMetricsCalculation();
  }

  /**
   * Start periodic metrics calculation
   */
  startMetricsCalculation() {
    setInterval(() => {
      this.updateAdvancedMetrics();
    }, this.metricsInterval);
  }

  /**
   * Calculate and update advanced metrics
   */
  updateAdvancedMetrics() {
    try {
      // Update performance metrics
      this.updatePerformanceMetricsSummary();
      
      // Update business metrics
      this.updateBusinessMetricsSummary();
      
      // Detect anomalies
      this.detectAnomalies();
      
      // Emit metrics update event
      this.emit('metricsUpdated', this.getAdvancedMetrics());
    } catch (error) {
      console.error('Error updating advanced metrics:', error);
    }
  }

  /**
   * Override updateMetrics to include advanced calculations
   */
  updateMetrics(logEntry) {
    // Call parent updateMetrics
    super.updateMetrics(logEntry);
    
    // Update advanced metrics
    this.updatePerformanceMetrics(logEntry);
    this.updateBusinessMetrics(logEntry);
    this.detectAnomalies(logEntry);
  }

  /**
   * Update performance metrics
   */
  updatePerformanceMetrics(logEntry) {
    const timestamp = new Date(logEntry.timestamp);
    const hour = timestamp.getHours();
    const minute = timestamp.getMinutes();
    const timeKey = `${hour}:${minute}`;
    
    // Response time metrics
    if (logEntry.responseTime) {
      if (!this.performanceMetrics.has('responseTime')) {
        this.performanceMetrics.set('responseTime', {
          values: [],
          sum: 0,
          count: 0,
          min: Infinity,
          max: 0,
          percentiles: { p50: 0, p90: 0, p95: 0, p99: 0 }
        });
      }
      
      const rtMetrics = this.performanceMetrics.get('responseTime');
      rtMetrics.values.push(logEntry.responseTime);
      rtMetrics.sum += logEntry.responseTime;
      rtMetrics.count++;
      rtMetrics.min = Math.min(rtMetrics.min, logEntry.responseTime);
      rtMetrics.max = Math.max(rtMetrics.max, logEntry.responseTime);
      
      // Calculate percentiles every 100 values
      if (rtMetrics.values.length % 100 === 0) {
        this.calculatePercentiles(rtMetrics);
      }
    }
    
    // Request rate metrics
    if (!this.performanceMetrics.has('requestRate')) {
      this.performanceMetrics.set('requestRate', new Map());
    }
    
    const rateMetrics = this.performanceMetrics.get('requestRate');
    if (!rateMetrics.has(timeKey)) {
      rateMetrics.set(timeKey, { count: 0, errors: 0, success: 0 });
    }
    
    const timeMetrics = rateMetrics.get(timeKey);
    timeMetrics.count++;
    
    if (logEntry.statusCode >= 400) {
      timeMetrics.errors++;
    } else {
      timeMetrics.success++;
    }
  }

  /**
   * Update business metrics
   */
  updateBusinessMetrics(logEntry) {
    // User activity metrics
    if (logEntry.ip) {
      if (!this.businessMetrics.has('activeUsers')) {
        this.businessMetrics.set('activeUsers', new Set());
      }
      this.businessMetrics.get('activeUsers').add(logEntry.ip);
    }
    
    // Route popularity
    if (logEntry.path || logEntry.url) {
      const route = logEntry.path || logEntry.url;
      if (!this.businessMetrics.has('routePopularity')) {
        this.businessMetrics.set('routePopularity', new Map());
      }
      
      const routeMetrics = this.businessMetrics.get('routePopularity');
      routeMetrics.set(route, (routeMetrics.get(route) || 0) + 1);
    }
    
    // Error tracking
    if (logEntry.statusCode >= 400) {
      if (!this.businessMetrics.has('errorTracking')) {
        this.businessMetrics.set('errorTracking', new Map());
      }
      
      const errorMetrics = this.businessMetrics.get('errorTracking');
      const errorKey = `${logEntry.statusCode}:${logEntry.path || logEntry.url}`;
      errorMetrics.set(errorKey, (errorMetrics.get(errorKey) || 0) + 1);
    }
  }

  /**
   * Detect anomalies in log patterns
   */
  detectAnomalies(logEntry) {
    // Ensure logEntry exists and has required properties
    if (!logEntry || typeof logEntry !== 'object') {
      return;
    }

    // Response time anomalies
    if (logEntry.responseTime && typeof logEntry.responseTime === 'number') {
      const rtMetrics = this.performanceMetrics.get('responseTime');
      if (rtMetrics && rtMetrics.count > 10) {
        const mean = rtMetrics.sum / rtMetrics.count;
        const variance = rtMetrics.values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rtMetrics.count;
        const stdDev = Math.sqrt(variance);
        
        if (Math.abs(logEntry.responseTime - mean) > this.anomalyThreshold * stdDev) {
          console.warn(`🚨 [Anomaly] Unusual response time: ${logEntry.responseTime}ms (mean: ${mean.toFixed(2)}ms, std: ${stdDev.toFixed(2)}ms)`);
        }
      }
    }
    
    // Error rate anomalies
    if (logEntry.timestamp) {
      const timeKey = `${new Date(logEntry.timestamp).getHours()}:${new Date(logEntry.timestamp).getMinutes()}`;
      const rateMetrics = this.performanceMetrics.get('requestRate');
      if (rateMetrics && rateMetrics.has(timeKey)) {
        const timeMetrics = rateMetrics.get(timeKey);
        const errorRate = timeMetrics.count > 0 ? timeMetrics.errors / timeMetrics.count : 0;
        
        if (errorRate > 0.1) { // 10% error rate threshold
          console.warn(`🚨 [Anomaly] High error rate: ${(errorRate * 100).toFixed(1)}% in time slot ${timeKey}`);
        }
      }
    }
  }

  /**
   * Calculate percentiles for performance metrics
   */
  calculatePercentiles(metrics) {
    const sorted = [...metrics.values].sort((a, b) => a - b);
    const len = sorted.length;
    
    metrics.percentiles = {
      p50: sorted[Math.floor(len * 0.5)] || 0,
      p90: sorted[Math.floor(len * 0.9)] || 0,
      p95: sorted[Math.floor(len * 0.95)] || 0,
      p99: sorted[Math.floor(len * 0.99)] || 0
    };
  }

  /**
   * Get advanced performance metrics
   */
  getAdvancedMetrics() {
    const baseMetrics = this.getMetrics();
    
    // Performance metrics
    const rtMetrics = this.performanceMetrics.get('responseTime');
    const performanceMetrics = rtMetrics ? {
      responseTime: {
        average: rtMetrics.count > 0 ? rtMetrics.sum / rtMetrics.count : 0,
        min: rtMetrics.min === Infinity ? 0 : rtMetrics.min,
        max: rtMetrics.max,
        percentiles: rtMetrics.percentiles,
        samples: rtMetrics.count
      }
    } : {};
    
    // Business metrics
    const activeUsers = this.businessMetrics.get('activeUsers');
    const routePopularity = this.businessMetrics.get('routePopularity');
    const errorTracking = this.businessMetrics.get('errorTracking');
    
    const businessMetrics = {
      activeUsers: activeUsers ? activeUsers.size : 0,
      topRoutes: routePopularity ? 
        Array.from(routePopularity.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([route, count]) => ({ route, count })) : [],
      topErrors: errorTracking ?
        Array.from(errorTracking.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([error, count]) => ({ error, count })) : []
    };
    
    // Request rate analysis
    const rateMetrics = this.performanceMetrics.get('requestRate');
    const requestRateAnalysis = rateMetrics ? {
      totalRequests: Array.from(rateMetrics.values()).reduce((sum, metrics) => sum + metrics.count, 0),
      totalErrors: Array.from(rateMetrics.values()).reduce((sum, metrics) => sum + metrics.errors, 0),
      averageErrorRate: Array.from(rateMetrics.values()).reduce((sum, metrics) => 
        sum + (metrics.count > 0 ? metrics.errors / metrics.count : 0), 0) / rateMetrics.size,
      peakHour: this.findPeakHour(rateMetrics)
    } : {};
    
    return {
      ...baseMetrics,
      performance: performanceMetrics,
      business: businessMetrics,
      requestRate: requestRateAnalysis,
      anomalies: this.getAnomalySummary()
    };
  }

  /**
   * Find peak hour from request rate data
   */
  findPeakHour(rateMetrics) {
    let peakHour = null;
    let maxRequests = 0;
    
    for (const [timeKey, metrics] of rateMetrics) {
      if (metrics.count > maxRequests) {
        maxRequests = metrics.count;
        peakHour = timeKey;
      }
    }
    
    return { hour: peakHour, requests: maxRequests };
  }

  /**
   * Get anomaly summary
   */
  getAnomalySummary() {
    // This would track anomalies over time
    return {
      responseTimeAnomalies: 0,
      errorRateAnomalies: 0,
      lastAnomaly: null
    };
  }

  /**
   * Get real-time analytics
   */
  getRealTimeAnalytics() {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const timeKey = `${currentHour}:${currentMinute}`;
    
    const rateMetrics = this.performanceMetrics.get('requestRate');
    const currentMetrics = rateMetrics ? rateMetrics.get(timeKey) : null;
    
    return {
      currentTime: timeKey,
      requestsThisMinute: currentMetrics ? currentMetrics.count : 0,
      errorsThisMinute: currentMetrics ? currentMetrics.errors : 0,
      errorRateThisMinute: currentMetrics && currentMetrics.count > 0 ? 
        (currentMetrics.errors / currentMetrics.count * 100).toFixed(1) : 0,
      activeUsers: this.businessMetrics.get('activeUsers') ? 
        this.businessMetrics.get('activeUsers').size : 0
    };
  }

  /**
   * Generate performance report
   */
  generatePerformanceReport() {
    const metrics = this.getAdvancedMetrics();
    
    return {
      summary: {
        totalRequests: metrics.totalRequests,
        totalErrors: metrics.totalErrors,
        errorRate: metrics.errorRate,
        averageResponseTime: metrics.performance?.responseTime?.average || 0,
        activeUsers: metrics.business?.activeUsers || 0
      },
      performance: {
        responseTime: metrics.performance?.responseTime || {},
        requestRate: metrics.requestRate || {}
      },
      business: {
        topRoutes: metrics.business?.topRoutes || [],
        topErrors: metrics.business?.topErrors || []
      },
      recommendations: this.generateRecommendations(metrics)
    };
  }

  /**
   * Generate recommendations based on metrics
   */
  generateRecommendations(metrics) {
    const recommendations = [];
    
    // Response time recommendations
    const avgResponseTime = metrics.performance?.responseTime?.average || 0;
    if (avgResponseTime > 1000) {
      recommendations.push({
        type: 'performance',
        severity: 'high',
        message: 'Average response time is high (>1s). Consider optimizing database queries or adding caching.',
        metric: 'responseTime',
        value: avgResponseTime
      });
    }
    
    // Error rate recommendations
    const errorRate = metrics.errorRate || 0;
    if (errorRate > 5) {
      recommendations.push({
        type: 'reliability',
        severity: 'high',
        message: 'Error rate is high (>5%). Investigate and fix underlying issues.',
        metric: 'errorRate',
        value: errorRate
      });
    }
    
    // Route popularity recommendations
    const topRoutes = metrics.business?.topRoutes || [];
    if (topRoutes.length > 0) {
      const mostPopular = topRoutes[0];
      if (mostPopular.count > 1000) {
        recommendations.push({
          type: 'optimization',
          severity: 'medium',
          message: `Route "${mostPopular.route}" is heavily used. Consider caching or optimization.`,
          metric: 'routePopularity',
          value: mostPopular.count
        });
      }
    }
    
    return recommendations;
  }

  /**
   * Export metrics to different formats
   */
  exportMetrics(format = 'json') {
    const metrics = this.getAdvancedMetrics();
    
    switch (format.toLowerCase()) {
      case 'json':
        return JSON.stringify(metrics, null, 2);
        
      case 'csv':
        const csvRows = [
          'metric,value,unit',
          `totalRequests,${metrics.totalRequests},count`,
          `totalErrors,${metrics.totalErrors},count`,
          `errorRate,${metrics.errorRate},%`,
          `averageResponseTime,${metrics.performance?.responseTime?.average || 0},ms`,
          `activeUsers,${metrics.business?.activeUsers || 0},count`
        ];
        return csvRows.join('\n');
        
      case 'report':
        return this.generatePerformanceReport();
        
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  /**
   * Update performance metrics summary
   */
  updatePerformanceMetricsSummary() {
    // Calculate average response times
    const responseTimeMetrics = this.performanceMetrics.get('responseTime');
    if (responseTimeMetrics && responseTimeMetrics.values.length > 0) {
      responseTimeMetrics.average = responseTimeMetrics.sum / responseTimeMetrics.count;
      this.calculatePercentiles(responseTimeMetrics);
    }
  }

  /**
   * Update business metrics summary
   */
  updateBusinessMetricsSummary() {
    // Calculate active users count
    const activeUsers = this.businessMetrics.get('activeUsers');
    if (activeUsers) {
      this.businessMetrics.set('activeUsersCount', activeUsers.size);
    }
    
    // Calculate top routes
    const routePopularity = this.businessMetrics.get('routePopularity');
    if (routePopularity) {
      const topRoutes = Array.from(routePopularity.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([route, count]) => ({ route, count }));
      this.businessMetrics.set('topRoutes', topRoutes);
    }
  }
} 