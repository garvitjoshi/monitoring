import { BasePlugin } from './base.js';

/**
 * Machine Learning Analytics Plugin
 * 
 * Provides:
 * - Advanced anomaly detection using statistical methods
 * - Predictive analytics for system performance
 * - Pattern recognition in log data
 * - Trend analysis and forecasting
 * - Intelligent alerting based on ML models
 */
export class MLAnalyticsPlugin extends BasePlugin {
  constructor(options = {}) {
    super('ml-analytics', {
      version: '1.0.0',
      description: 'Machine learning analytics and predictive insights',
      author: 'Sherlock Team',
      ...options
    });

    // ML configuration
    this.config = {
      anomalyThreshold: options.anomalyThreshold || 2.5, // Standard deviations
      predictionWindow: options.predictionWindow || 60, // Minutes
      trainingDataSize: options.trainingDataSize || 1000, // Data points
      updateInterval: options.updateInterval || 300000, // 5 minutes
      ...options.config
    };

    // ML state
    this.trainingData = [];
    this.models = {
      responseTime: null,
      errorRate: null,
      throughput: null
    };
    this.predictions = new Map();
    this.anomalies = [];
    this.trends = new Map();
  }

  /**
   * Initialize ML models
   */
  async initialize() {
    try {
      // Initialize ML models for different metrics
      this.models = {
        responseTime: this.createModel('responseTime'),
        errorRate: this.createModel('errorRate'),
        throughput: this.createModel('throughput')
      };
      
      // Initialize anomaly detectors
      this.anomalyDetectors = {
        responseTime: this.createAnomalyDetector('responseTime'),
        errorRate: this.createAnomalyDetector('errorRate'),
        throughput: this.createAnomalyDetector('throughput')
      };
      
      // Initialize business metrics
      this.businessMetrics = {
        response_time: { target: 200, current: 0 },
        error_rate: { target: 0.01, current: 0 },
        throughput: { target: 1000, current: 0 }
      };
      
    } catch (error) {
      console.error('❌ [MLAnalyticsPlugin] Error initializing ML models:', error);
      throw error;
    }
  }

  /**
   * Process new log entry
   */
  onNewLog(logEntry) {
    try {
      // Extract metrics from log entry
      const metrics = this.extractMetrics(logEntry);
      
      // Update training data
      this.updateTrainingData(metrics);
      
      // Update models
      this.updateModels(metrics);
      
      // Check for anomalies
      this.detectAnomalies(metrics);
      
      // Update business metrics
      this.updateBusinessMetrics(metrics);
      
      // Generate predictions
      this.generatePredictions();
      
    } catch (error) {
      console.error('❌ [MLAnalyticsPlugin] Error processing log:', error);
    }
  }

  /**
   * Update ML models with new data
   */
  updateModels(metrics) {
    try {
      // Update each model with new data
      for (const [metricType, value] of Object.entries(metrics)) {
        if (this.models[metricType] && typeof value === 'number') {
          this.models[metricType].update(value);
        }
      }
      
    } catch (error) {
      console.error('❌ [MLAnalyticsPlugin] Error updating models:', error);
    }
  }

  /**
   * Detect anomalies in metrics
   */
  detectAnomalies(metrics) {
    try {
      for (const [metricType, value] of Object.entries(metrics)) {
        if (this.anomalyDetectors[metricType] && typeof value === 'number') {
          const isAnomaly = this.anomalyDetectors[metricType].detect(value);
          if (isAnomaly) {
            this.emit('anomaly', {
              metric: metricType,
              value: value,
              severity: 'high',
              timestamp: new Date().toISOString()
            });
          }
        }
      }
    } catch (error) {
      console.error('❌ [MLAnalyticsPlugin] Error detecting anomalies:', error);
    }
  }

  /**
   * Add log entry to training data
   */
  addToTrainingData(logEntry) {
    const dataPoint = {
      timestamp: new Date(logEntry.timestamp).getTime(),
      responseTime: logEntry.responseTime || 0,
      statusCode: logEntry.statusCode || 200,
      isError: logEntry.statusCode >= 400,
      method: logEntry.method || 'GET',
      path: logEntry.path || logEntry.url || '/'
    };

    this.trainingData.push(dataPoint);

    // Keep only recent data
    if (this.trainingData.length > this.config.trainingDataSize) {
      this.trainingData.shift();
    }
  }

  /**
   * Update ML models
   */
  updateModels() {
    if (this.trainingData.length < 100) return; // Need minimum data

    try {
      // Update response time model
      this.updateResponseTimeModel();
      
      // Update error rate model
      this.updateErrorRateModel();
      
      // Update throughput model
      this.updateThroughputModel();
      
    } catch (error) {
      console.error('❌ [MLAnalyticsPlugin] Error updating models:', error);
    }
  }

  /**
   * Update response time prediction model
   */
  updateResponseTimeModel() {
    const responseTimes = this.trainingData
      .filter(d => d.responseTime > 0)
      .map(d => d.responseTime);

    if (responseTimes.length < 50) return;

    // Calculate moving average and standard deviation
    const recent = responseTimes.slice(-20);
    const mean = recent.reduce((sum, val) => sum + val, 0) / recent.length;
    const variance = recent.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / recent.length;
    const stdDev = Math.sqrt(variance);

    this.models.responseTime = {
      mean,
      stdDev,
      trend: this.calculateTrend(responseTimes.slice(-10), responseTimes.slice(-20, -10))
    };
  }

  /**
   * Update error rate prediction model
   */
  updateErrorRateModel() {
    const errors = this.trainingData.filter(d => d.isError);
    const total = this.trainingData.length;
    const errorRate = total > 0 ? errors.length / total : 0;

    // Calculate error rate trend
    const recentErrors = this.trainingData.slice(-50).filter(d => d.isError).length;
    const recentTotal = Math.min(50, this.trainingData.length);
    const recentErrorRate = recentTotal > 0 ? recentErrors / recentTotal : 0;

    this.models.errorRate = {
      current: errorRate,
      recent: recentErrorRate,
      trend: errorRate - recentErrorRate
    };
  }

  /**
   * Update throughput prediction model
   */
  updateThroughputModel() {
    const now = Date.now();
    const windowMs = 60000; // 1 minute window
    const recent = this.trainingData.filter(d => now - d.timestamp < windowMs);
    
    const throughput = recent.length; // requests per minute

    this.models.throughput = {
      current: throughput,
      trend: this.calculateThroughputTrend()
    };
  }

  /**
   * Calculate trend between two arrays
   */
  calculateTrend(current, previous) {
    if (previous.length === 0 || current.length === 0) return 0;
    
    const currentAvg = current.reduce((sum, val) => sum + val, 0) / current.length;
    const previousAvg = previous.reduce((sum, val) => sum + val, 0) / previous.length;
    
    if (previousAvg === 0) return 0;
    return ((currentAvg - previousAvg) / previousAvg) * 100;
  }

  /**
   * Calculate throughput trend
   */
  calculateThroughputTrend() {
    const windows = [];
    const now = Date.now();
    
    // Calculate throughput for last 5 minutes
    for (let i = 0; i < 5; i++) {
      const start = now - (i + 1) * 60000;
      const end = now - i * 60000;
      const count = this.trainingData.filter(d => d.timestamp >= start && d.timestamp < end).length;
      windows.unshift(count);
    }
    
    return this.calculateTrend(windows.slice(-2), windows.slice(-4, -2));
  }

  /**
   * Detect anomalies using ML models
   */
  detectAnomalies(logEntry) {
    if (!this.models.responseTime) return;

    const responseTime = logEntry.responseTime;
    if (responseTime && this.models.responseTime) {
      const { mean, stdDev } = this.models.responseTime;
      const zScore = Math.abs(responseTime - mean) / stdDev;
      
      if (zScore > this.config.anomalyThreshold) {
        const anomaly = {
          type: 'response_time_anomaly',
          severity: zScore > 4 ? 'high' : 'medium',
          value: responseTime,
          expected: mean,
          zScore: zScore.toFixed(2),
          timestamp: new Date().toISOString(),
          logEntry: logEntry
        };
        
        this.anomalies.push(anomaly);
        this.emit('anomaly', anomaly);
        
      }
    }
  }

  /**
   * Update trends analysis
   */
  updateTrends(logEntry) {
    const hour = new Date(logEntry.timestamp).getHours();
    const key = `${hour}:${logEntry.method}:${logEntry.path}`;
    
    if (!this.trends.has(key)) {
      this.trends.set(key, {
        count: 0,
        totalResponseTime: 0,
        errors: 0,
        lastUpdate: Date.now()
      });
    }
    
    const trend = this.trends.get(key);
    trend.count++;
    trend.totalResponseTime += logEntry.responseTime || 0;
    if (logEntry.statusCode >= 400) trend.errors++;
    trend.lastUpdate = Date.now();
  }

  /**
   * Generate predictions
   */
  generatePredictions() {
    if (!this.models.responseTime) return;

    const now = Date.now();
    const predictions = {};

    // Predict response time for next 5 minutes
    if (this.models.responseTime.trend !== undefined) {
      const currentMean = this.models.responseTime.mean;
      const trendFactor = 1 + (this.models.responseTime.trend / 100);
      predictions.responseTime = {
        next5min: currentMean * trendFactor,
        next15min: currentMean * Math.pow(trendFactor, 3),
        confidence: this.calculateConfidence()
      };
    }

    // Predict error rate
    if (this.models.errorRate) {
      predictions.errorRate = {
        next5min: Math.max(0, this.models.errorRate.recent + this.models.errorRate.trend * 0.1),
        trend: this.models.errorRate.trend
      };
    }

    // Predict throughput
    if (this.models.throughput) {
      predictions.throughput = {
        next5min: this.models.throughput.current * (1 + this.models.throughput.trend / 100),
        trend: this.models.throughput.trend
      };
    }

    this.predictions.set(now, predictions);
    
    // Keep only recent predictions
    const cutoff = now - 3600000; // 1 hour
    for (const [timestamp] of this.predictions) {
      if (timestamp < cutoff) {
        this.predictions.delete(timestamp);
      }
    }
  }

  /**
   * Calculate prediction confidence
   */
  calculateConfidence() {
    const dataSize = this.trainingData.length;
    const minData = this.config.trainingDataSize;
    
    if (dataSize < minData * 0.5) return 0.3; // Low confidence
    if (dataSize < minData * 0.8) return 0.6; // Medium confidence
    return 0.9; // High confidence
  }

  /**
   * Get ML insights
   */
  getMLInsights() {
    const insights = {
      models: {
        responseTime: this.models.responseTime ? {
          mean: this.models.responseTime.mean.toFixed(2),
          stdDev: this.models.responseTime.stdDev.toFixed(2),
          trend: this.models.responseTime.trend.toFixed(2)
        } : null,
        errorRate: this.models.errorRate ? {
          current: (this.models.errorRate.current * 100).toFixed(2),
          recent: (this.models.errorRate.recent * 100).toFixed(2),
          trend: this.models.errorRate.trend.toFixed(2)
        } : null,
        throughput: this.models.throughput ? {
          current: this.models.throughput.current,
          trend: this.models.throughput.trend.toFixed(2)
        } : null
      },
      predictions: Array.from(this.predictions.entries()).slice(-5),
      anomalies: this.anomalies.slice(-10),
      trends: Array.from(this.trends.entries()).slice(-10),
      trainingDataSize: this.trainingData.length,
      confidence: this.calculateConfidence()
    };

    return insights;
  }

  /**
   * Get recent predictions
   */
  getRecentPredictions() {
    const recent = Array.from(this.predictions.entries()).slice(-5);
    return recent.map(([timestamp, predictions]) => ({
      timestamp: new Date(timestamp).toISOString(),
      predictions
    }));
  }

  /**
   * Get anomaly summary
   */
  getAnomalySummary() {
    const recent = this.anomalies.slice(-24); // Last 24 anomalies
    const highSeverity = recent.filter(a => a.severity === 'high').length;
    const mediumSeverity = recent.filter(a => a.severity === 'medium').length;
    
    return {
      total: this.anomalies.length,
      recent: recent.length,
      highSeverity,
      mediumSeverity,
      lastAnomaly: recent.length > 0 ? recent[recent.length - 1] : null
    };
  }

  /**
   * Override getStatus to include ML information
   */
  getStatus() {
    return {
      ...super.getStatus(),
      ml: {
        trainingDataSize: this.trainingData.length,
        modelsActive: Object.values(this.models).filter(m => m !== null).length,
        predictionsCount: this.predictions.size,
        anomaliesCount: this.anomalies.length,
        confidence: this.calculateConfidence()
      }
    };
  }
} 