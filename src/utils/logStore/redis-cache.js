import Redis from 'ioredis';

/**
 * Redis Cache Manager for Monitoring
 * 
 * Provides:
 * - Log batching for reduced database writes
 * - Caching for frequently accessed logs
 * - Distributed monitoring support
 * - Performance optimization
 */
export class RedisCacheManager {
  constructor(options = {}) {
    this.config = {
      redisUrl: options.redisUrl || process.env.REDIS_URL || 'redis://localhost:6379',
      batchSize: options.batchSize || 100,
      batchTimeout: options.batchTimeout || 5000, // 5 seconds
      cacheTTL: options.cacheTTL || 3600, // 1 hour
      enableCompression: options.enableCompression ?? true,
      ...options
    };

    this.redisClient = null;
    this.batchQueue = [];
    this.batchTimer = null;
    this.isConnected = false;
  }

  /**
   * Initialize Redis connection
   */
  async initialize() {
    try {
      this.redisClient = new Redis(this.config.redisUrl, {
        retryDelayOnFailover: 100,
        enableReadyCheck: false,
        maxRetriesPerRequest: null,
        lazyConnect: true,
        keepAlive: 30000,
        connectTimeout: 10000,
        commandTimeout: 5000,
        retryDelayOnClusterDown: 300,
        enableOfflineQueue: false,
        maxLoadingTimeout: 10000,
        retryDelayOnFailover: 100,
        enableReadyCheck: false,
        maxRetriesPerRequest: null,
        lazyConnect: true,
        keepAlive: 30000,
        connectTimeout: 10000,
        commandTimeout: 5000,
        retryDelayOnClusterDown: 300,
        enableOfflineQueue: false,
        maxLoadingTimeout: 10000
      });

      this.redisClient.on('connect', () => {
        console.log('✅ Redis cache connected');
        this.isConnected = true;
      });

      this.redisClient.on('error', (error) => {
        console.error('❌ Redis cache error:', error);
        this.isConnected = false;
      });

      this.redisClient.on('close', () => {
        console.log('🔌 Redis cache disconnected');
        this.isConnected = false;
      });

      await this.redisClient.connect();
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Redis cache:', error);
      return false;
    }
  }

  /**
   * Add log to batch queue
   */
  async addToBatch(logEntry) {
    if (!this.isConnected) return false;

    try {
      // Add to batch queue
      this.batchQueue.push(logEntry);

      // Start batch timer if not already running
      if (!this.batchTimer) {
        this.batchTimer = setTimeout(() => {
          this.flushBatch();
        }, this.config.batchTimeout);
      }

      // Flush immediately if batch is full
      if (this.batchQueue.length >= this.config.batchSize) {
        await this.flushBatch();
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to add log to batch:', error);
      return false;
    }
  }

  /**
   * Flush batch queue to Redis
   */
  async flushBatch() {
    if (!this.isConnected || this.batchQueue.length === 0) return;

    try {
      const batch = [...this.batchQueue];
      this.batchQueue = [];
      
      if (this.batchTimer) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }

      // Use Redis pipeline for batch operations
      const pipeline = this.redisClient.pipeline();

      batch.forEach((logEntry, index) => {
        const key = `log:${Date.now()}:${index}`;
        const value = JSON.stringify(logEntry);
        
        // Set with TTL
        pipeline.setex(key, this.config.cacheTTL, value);
        
        // Add to recent logs set
        pipeline.zadd('recent_logs', Date.now(), key);
        
        // Add to level-based sets
        pipeline.zadd(`logs:${logEntry.level}`, Date.now(), key);
        
        // Add to method-based sets
        if (logEntry.method) {
          pipeline.zadd(`logs:method:${logEntry.method}`, Date.now(), key);
        }
      });

      // Execute pipeline
      await pipeline.exec();
      
      console.log(`📦 [Redis] Batched ${batch.length} logs`);
    } catch (error) {
      console.error('❌ Failed to flush batch:', error);
    }
  }

  /**
   * Cache frequently accessed logs
   */
  async cacheLogs(logs, key = 'frequent_logs') {
    if (!this.isConnected) return false;

    try {
      const value = JSON.stringify(logs);
      await this.redisClient.setex(key, this.config.cacheTTL, value);
      return true;
    } catch (error) {
      console.error('❌ Failed to cache logs:', error);
      return false;
    }
  }

  /**
   * Get cached logs
   */
  async getCachedLogs(key = 'frequent_logs') {
    if (!this.isConnected) return null;

    try {
      const value = await this.redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('❌ Failed to get cached logs:', error);
      return null;
    }
  }

  /**
   * Get recent logs from Redis
   */
  async getRecentLogs(limit = 100) {
    if (!this.isConnected) return [];

    try {
      const keys = await this.redisClient.zrevrange('recent_logs', 0, limit - 1);
      if (keys.length === 0) return [];

      const pipeline = this.redisClient.pipeline();
      keys.forEach(key => pipeline.get(key));
      
      const results = await pipeline.exec();
      return results
        .map(([err, value]) => err ? null : JSON.parse(value))
        .filter(Boolean);
    } catch (error) {
      console.error('❌ Failed to get recent logs:', error);
      return [];
    }
  }

  /**
   * Get logs by level
   */
  async getLogsByLevel(level, limit = 100) {
    if (!this.isConnected) return [];

    try {
      const keys = await this.redisClient.zrevrange(`logs:${level}`, 0, limit - 1);
      if (keys.length === 0) return [];

      const pipeline = this.redisClient.pipeline();
      keys.forEach(key => pipeline.get(key));
      
      const results = await pipeline.exec();
      return results
        .map(([err, value]) => err ? null : JSON.parse(value))
        .filter(Boolean);
    } catch (error) {
      console.error('❌ Failed to get logs by level:', error);
      return [];
    }
  }

  /**
   * Get logs by method
   */
  async getLogsByMethod(method, limit = 100) {
    if (!this.isConnected) return [];

    try {
      const keys = await this.redisClient.zrevrange(`logs:method:${method}`, 0, limit - 1);
      if (keys.length === 0) return [];

      const pipeline = this.redisClient.pipeline();
      keys.forEach(key => pipeline.get(key));
      
      const results = await pipeline.exec();
      return results
        .map(([err, value]) => err ? null : JSON.parse(value))
        .filter(Boolean);
    } catch (error) {
      console.error('❌ Failed to get logs by method:', error);
      return [];
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats() {
    if (!this.isConnected) return null;

    try {
      const info = await this.redisClient.info();
      const memory = await this.redisClient.memory('usage');
      
      return {
        connected: this.isConnected,
        batchQueueSize: this.batchQueue.length,
        memoryUsage: memory,
        info: info
      };
    } catch (error) {
      console.error('❌ Failed to get cache stats:', error);
      return null;
    }
  }

  /**
   * Clear cache
   */
  async clearCache() {
    if (!this.isConnected) return false;

    try {
      await this.redisClient.flushdb();
      console.log('🗑️ [Redis] Cache cleared');
      return true;
    } catch (error) {
      console.error('❌ Failed to clear cache:', error);
      return false;
    }
  }

  /**
   * Shutdown Redis connection
   */
  async shutdown() {
    try {
      // Flush any remaining batch
      await this.flushBatch();
      
      if (this.redisClient) {
        await this.redisClient.quit();
      }
      
      console.log('🔌 Redis cache shutdown complete');
    } catch (error) {
      console.error('❌ Error during Redis shutdown:', error);
    }
  }
}

export default RedisCacheManager; 