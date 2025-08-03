import EventEmitter from 'events';

/**
 * Performance Optimizer for Monitoring Package
 * 
 * Features:
 * - Request batching and throttling
 * - Intelligent caching
 * - Performance monitoring
 * - Adaptive rate limiting
 * - Response time optimization
 * - Database query optimization
 */
export class PerformanceOptimizer extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      // Batching settings
      batchSize: options.batchSize || 100,
      batchTimeout: options.batchTimeout || 1000, // 1 second
      
      // Caching settings
      enableCache: options.enableCache ?? true,
      cacheTTL: options.cacheTTL || 300000, // 5 minutes
      maxCacheSize: options.maxCacheSize || 1000,
      
      // Rate limiting
      enableRateLimit: options.enableRateLimit ?? true,
      maxRequestsPerMinute: options.maxRequestsPerMinute || 1000,
      
      // Performance thresholds
      slowQueryThreshold: options.slowQueryThreshold || 1000, // 1 second
      responseTimeThreshold: options.responseTimeThreshold || 2000, // 2 seconds
      
      // Monitoring settings
      monitorInterval: options.monitorInterval || 60000, // 1 minute
      
      ...options
    };
    
    this.metrics = {
      requests: [],
      cacheHits: 0,
      cacheMisses: 0,
      slowQueries: [],
      performanceWarnings: []
    };
    
    this.cache = new Map();
    this.requestQueue = [];
    this.isProcessing = false;
    this.monitorInterval = null;
  }

  /**
   * Initialize performance optimizer
   */
  async initialize() {
    console.log('⚡ Initializing Performance Optimizer...');
    
    // Start monitoring
    this.startMonitoring();
    
    // Start cache cleanup
    this.startCacheCleanup();
    
    console.log('✅ Performance Optimizer initialized');
    this.emit('initialized');
  }

  /**
   * Batch requests for better performance
   */
  async batchRequests(requests) {
    if (!Array.isArray(requests) || requests.length === 0) {
      return [];
    }
    
    const batches = [];
    for (let i = 0; i < requests.length; i += this.config.batchSize) {
      batches.push(requests.slice(i, i + this.config.batchSize));
    }
    
    const results = [];
    for (const batch of batches) {
      try {
        const batchResults = await Promise.all(batch.map(req => this.processRequest(req)));
        results.push(...batchResults);
      } catch (error) {
        console.error('❌ Batch processing error:', error);
        // Add failed requests to results
        results.push(...batch.map(() => ({ error: error.message })));
      }
    }
    
    return results;
  }

  /**
   * Process a single request with caching and monitoring
   */
  async processRequest(request) {
    const startTime = Date.now();
    const cacheKey = this.generateCacheKey(request);
    
    // Check cache first
    if (this.config.enableCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) {
        this.metrics.cacheHits++;
        return cached;
      }
    }
    
    try {
      // Process the request
      const result = await this.executeRequest(request);
      
      // Cache the result
      if (this.config.enableCache && result && !result.error) {
        this.setCache(cacheKey, result);
      }
      
      // Record metrics
      const duration = Date.now() - startTime;
      this.recordRequestMetrics(request, duration, result);
      
      // Check for slow queries
      if (duration > this.config.slowQueryThreshold) {
        this.recordSlowQuery(request, duration);
      }
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.recordRequestMetrics(request, duration, { error: error.message });
      throw error;
    }
  }

  /**
   * Execute the actual request (placeholder)
   */
  async executeRequest(request) {
    // This should be implemented based on the specific request type
    // For now, we'll just return the request as-is
    return request;
  }

  /**
   * Generate cache key for request
   */
  generateCacheKey(request) {
    if (typeof request === 'string') {
      return `req_${request}`;
    }
    
    if (typeof request === 'object') {
      const key = JSON.stringify(request);
      return `req_${this.hashString(key)}`;
    }
    
    return `req_${Date.now()}`;
  }

  /**
   * Simple string hash function
   */
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Get value from cache
   */
  getFromCache(key) {
    const cached = this.cache.get(key);
    if (!cached) {
      this.metrics.cacheMisses++;
      return null;
    }
    
    // Check if cache entry is expired
    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      this.metrics.cacheMisses++;
      return null;
    }
    
    this.metrics.cacheHits++;
    return cached.value;
  }

  /**
   * Set value in cache
   */
  setCache(key, value) {
    // Check cache size limit
    if (this.cache.size >= this.config.maxCacheSize) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    
    this.cache.set(key, {
      value,
      expiry: Date.now() + this.config.cacheTTL,
      timestamp: Date.now()
    });
  }

  /**
   * Record request metrics
   */
  recordRequestMetrics(request, duration, result) {
    const metric = {
      timestamp: Date.now(),
      duration,
      success: !result.error,
      type: this.getRequestType(request),
      cacheHit: this.metrics.cacheHits > this.metrics.cacheMisses
    };
    
    this.metrics.requests.push(metric);
    
    // Keep only last 1000 requests
    if (this.metrics.requests.length > 1000) {
      this.metrics.requests.shift();
    }
    
    // Emit performance event
    this.emit('requestProcessed', metric);
  }

  /**
   * Record slow query
   */
  recordSlowQuery(request, duration) {
    const slowQuery = {
      request,
      duration,
      timestamp: Date.now(),
      type: this.getRequestType(request)
    };
    
    this.metrics.slowQueries.push(slowQuery);
    
    // Keep only last 100 slow queries
    if (this.metrics.slowQueries.length > 100) {
      this.metrics.slowQueries.shift();
    }
    
    console.warn(`🐌 Slow query detected: ${duration}ms - ${this.getRequestType(request)}`);
    this.emit('slowQuery', slowQuery);
  }

  /**
   * Get request type
   */
  getRequestType(request) {
    if (typeof request === 'string') {
      return 'string';
    }
    
    if (typeof request === 'object') {
      if (request.method) return 'http';
      if (request.query) return 'database';
      if (request.type) return request.type;
    }
    
    return 'unknown';
  }

  /**
   * Start performance monitoring
   */
  startMonitoring() {
    if (this.monitorInterval) return;
    
    this.monitorInterval = setInterval(() => {
      this.checkPerformance();
    }, this.config.monitorInterval);
    
    console.log('📊 Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
  }

  /**
   * Check performance and emit warnings
   */
  checkPerformance() {
    const stats = this.getPerformanceStats();
    
    // Check for performance issues
    if (stats.averageResponseTime > this.config.responseTimeThreshold) {
      const warning = {
        type: 'high_response_time',
        averageResponseTime: stats.averageResponseTime,
        threshold: this.config.responseTimeThreshold,
        timestamp: Date.now()
      };
      
      this.metrics.performanceWarnings.push(warning);
      console.warn(`⚠️ High average response time: ${stats.averageResponseTime}ms`);
      this.emit('performanceWarning', warning);
    }
    
    // Check cache hit rate
    const cacheHitRate = stats.cacheHitRate;
    if (cacheHitRate < 0.5) {
      const warning = {
        type: 'low_cache_hit_rate',
        cacheHitRate,
        timestamp: Date.now()
      };
      
      this.metrics.performanceWarnings.push(warning);
      console.warn(`⚠️ Low cache hit rate: ${(cacheHitRate * 100).toFixed(1)}%`);
      this.emit('performanceWarning', warning);
    }
    
    // Emit performance update
    this.emit('performanceUpdate', stats);
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    const recent = this.metrics.requests.slice(-100);
    
    if (recent.length === 0) {
      return {
        totalRequests: 0,
        averageResponseTime: 0,
        successRate: 0,
        cacheHitRate: 0,
        slowQueries: this.metrics.slowQueries.length
      };
    }
    
    const totalRequests = recent.length;
    const successfulRequests = recent.filter(r => r.success).length;
    const totalDuration = recent.reduce((sum, r) => sum + r.duration, 0);
    const cacheHits = recent.filter(r => r.cacheHit).length;
    
    return {
      totalRequests,
      averageResponseTime: totalDuration / totalRequests,
      successRate: successfulRequests / totalRequests,
      cacheHitRate: cacheHits / totalRequests,
      slowQueries: this.metrics.slowQueries.length,
      cacheSize: this.cache.size,
      performanceWarnings: this.metrics.performanceWarnings.length
    };
  }

  /**
   * Start cache cleanup
   */
  startCacheCleanup() {
    setInterval(() => {
      this.cleanupCache();
    }, this.config.cacheTTL);
  }

  /**
   * Cleanup expired cache entries
   */
  cleanupCache() {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiry) {
        this.cache.delete(key);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      console.log(`🧹 Cleaned up ${cleaned} expired cache entries`);
    }
  }

  /**
   * Clear all cache
   */
  clearCache() {
    this.cache.clear();
    console.log('🗑️ Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      maxSize: this.config.maxCacheSize,
      hitRate: this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses),
      hits: this.metrics.cacheHits,
      misses: this.metrics.cacheMisses
    };
  }

  /**
   * Optimize database queries
   */
  optimizeDatabaseQueries(queries) {
    // Group similar queries
    const grouped = this.groupQueries(queries);
    
    // Optimize each group
    const optimized = [];
    for (const [type, group] of grouped) {
      const optimizedGroup = this.optimizeQueryGroup(type, group);
      optimized.push(...optimizedGroup);
    }
    
    return optimized;
  }

  /**
   * Group similar queries
   */
  groupQueries(queries) {
    const groups = new Map();
    
    for (const query of queries) {
      const type = this.getQueryType(query);
      if (!groups.has(type)) {
        groups.set(type, []);
      }
      groups.get(type).push(query);
    }
    
    return groups;
  }

  /**
   * Get query type
   */
  getQueryType(query) {
    if (typeof query === 'string') {
      return 'string';
    }
    
    if (query.collection) return 'mongodb';
    if (query.table) return 'sql';
    if (query.index) return 'index';
    
    return 'unknown';
  }

  /**
   * Optimize a group of queries
   */
  optimizeQueryGroup(type, queries) {
    switch (type) {
      case 'mongodb':
        return this.optimizeMongoDBQueries(queries);
      case 'sql':
        return this.optimizeSQLQueries(queries);
      default:
        return queries;
    }
  }

  /**
   * Optimize MongoDB queries
   */
  optimizeMongoDBQueries(queries) {
    // Add indexes for frequently queried fields
    const indexSuggestions = this.suggestIndexes(queries);
    
    // Batch similar operations
    const batched = this.batchMongoDBOperations(queries);
    
    return {
      queries: batched,
      optimizations: {
        indexes: indexSuggestions,
        batching: batched.length < queries.length
      }
    };
  }

  /**
   * Optimize SQL queries
   */
  optimizeSQLQueries(queries) {
    // Add query hints
    const optimized = queries.map(query => ({
      ...query,
      hints: this.suggestSQLHints(query)
    }));
    
    return optimized;
  }

  /**
   * Suggest indexes for MongoDB queries
   */
  suggestIndexes(queries) {
    const fieldFrequency = {};
    
    for (const query of queries) {
      if (query.filter) {
        for (const field of Object.keys(query.filter)) {
          fieldFrequency[field] = (fieldFrequency[field] || 0) + 1;
        }
      }
    }
    
    return Object.entries(fieldFrequency)
      .filter(([field, count]) => count > 5)
      .map(([field, count]) => ({
        field,
        frequency: count,
        suggestion: `Create index on ${field}`
      }));
  }

  /**
   * Suggest SQL hints
   */
  suggestSQLHints(query) {
    const hints = [];
    
    if (query.type === 'SELECT' && query.limit > 1000) {
      hints.push('USE INDEX');
    }
    
    if (query.type === 'UPDATE' && query.where) {
      hints.push('FORCE INDEX');
    }
    
    return hints;
  }

  /**
   * Batch MongoDB operations
   */
  batchMongoDBOperations(queries) {
    const operations = {
      insert: [],
      update: [],
      delete: [],
      find: []
    };
    
    for (const query of queries) {
      if (query.operation) {
        operations[query.operation].push(query);
      }
    }
    
    return operations;
  }

  /**
   * Shutdown performance optimizer
   */
  async shutdown() {
    console.log('🛑 Shutting down Performance Optimizer...');
    
    this.stopMonitoring();
    this.clearCache();
    
    console.log('✅ Performance Optimizer shut down');
    this.emit('shutdown');
  }
}

export default PerformanceOptimizer; 