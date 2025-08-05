import { PersistentLogStore } from './persistence.js';
import monitoringDatabase from '../../database.js';

/**
 * Database LogStore Module
 * 
 * Handles MongoDB operations with:
 * - Connection pooling
 * - Indexing
 * - Aggregation queries
 * - Backup and restore
 */
export class DatabaseLogStore extends PersistentLogStore {
  constructor(options = {}) {
    super(options);
    
    console.log('🔍 [DatabaseLogStore] Constructor called with options:', {
      hasDatabase: !!options.database,
      databaseType: options.database?.type,
      databaseCollection: options.database?.collection,
      hasMongooseConnection: !!options.database?.mongooseConnection
    });
    
    console.log('🔍 [DatabaseLogStore] Config after super():', {
      hasConfig: !!this.config,
      hasConfigDatabase: !!this.config?.database,
      configDatabaseType: this.config?.database?.type,
      configDatabaseCollection: this.config?.database?.collection
    });
    
    // Database connection - use shared connection
    this.client = null;
    this.db = null;
    this.collection = null;
    this.connectionAttempted = false;
    this.connectionFailed = false;
    
    // Connection settings
    this.connectionString = this.config.database?.url || 'mongodb://localhost:27017';
    this.databaseName = this.config.database?.database || 'monitoring';
    this.collectionName = this.config.database?.collection || 'monitoring_logs';
    
    // Database options
    this.dbOptions = this.config.database?.options || {
      enableIndexes: true,
      enableTTL: true,
      ttlDays: 30,
      maxLogsPerCollection: 100000,
      compression: true,
      trackPerformance: true,
      trackErrors: true,
      trackUserAgents: true,
      trackIPAddresses: true,
      batchSize: 100,
      flushInterval: 15000,
      archiveOldLogs: true,
      retentionDays: 90
    };
    
    // Initialize database connection asynchronously
    this.initializeDatabase().catch(error => {
      console.error('❌ Failed to initialize database in constructor:', error);
    });
  }

  /**
   * Initialize database connection
   */
  async initializeDatabase() {
    console.log('🗄️ [Database] Initializing database...');
    console.log('🗄️ [Database] Config:', {
      type: this.config.database?.type,
      database: this.config.database?.database,
      collection: this.config.database?.collection,
      mongooseConnection: this.config.database?.mongooseConnection ? 'provided' : 'not provided'
    });
    
    if (!this.config.database || this.connectionFailed) {
      console.log('🗄️ [Database] Database storage disabled or connection failed');
      return;
    }

    if (this.connectionAttempted) {
      console.log('🗄️ [Database] Already attempted initialization');
      return; // Already attempted
    }

    this.connectionAttempted = true;

    try {
      // Check if Mongoose connection is provided (preferred)
      if (this.config.mongooseConnection || this.config.database?.mongooseConnection) {
        const mongooseConnection = this.config.mongooseConnection || this.config.database.mongooseConnection;
        console.log('🗄️ [Database] Using provided Mongoose connection...');
        
        // Handle different Mongoose connection structures
        if (mongooseConnection.connection && mongooseConnection.connection.db) {
          this.client = mongooseConnection.connection.db;
          this.db = mongooseConnection.connection.db;
        } else if (mongooseConnection.db) {
          this.client = mongooseConnection.db;
          this.db = mongooseConnection.db;
        } else {
          console.log('❌ [Database] Invalid Mongoose connection structure');
          this.connectionFailed = true;
          return;
        }
        
        // Ensure collection exists by creating it if it doesn't
        await this.ensureCollectionExists();
        
        console.log(`🗄️ [Database] Using shared Mongoose connection - Database: ${this.databaseName}, Collection: ${this.collectionName}`);
      }
      // Try to use shared database connection second
      else if (monitoringDatabase.isAvailable()) {
        this.client = monitoringDatabase.getClient();
        this.db = monitoringDatabase.getDatabase();
        
        // Ensure collection exists by creating it if it doesn't
        await this.ensureCollectionExists();
        
        console.log(`🗄️ [Database] Using shared Mongoose connection - Database: ${this.databaseName}, Collection: ${this.collectionName}`);
      } 
      // No fallback - Mongoose connection required
      else {
        console.log('⚠️ [Database] No Mongoose connection available. Database storage disabled.');
        this.connectionFailed = true;
        return;
      }
      
      // Create indexes for better performance
      await this.createIndexes();
      
      // Load logs from database
      await this.loadFromDatabase();
      
    } catch (error) {
      console.error('❌ Failed to initialize database:', error);
      this.connectionFailed = true;
      this.config.database = null;
      this.client = null;
      this.db = null;
      this.collection = null;
    }
  }

  /**
   * Ensure collection exists by creating it if it doesn't
   */
  async ensureCollectionExists() {
    try {
      console.log(`🗄️ [Database] Ensuring collection exists: ${this.collectionName}`);
      console.log(`🗄️ [Database] Database: ${this.databaseName}`);
      
      // Check if collection exists
      const collections = await this.db.listCollections({ name: this.collectionName }).toArray();
      console.log(`🗄️ [Database] Found collections:`, collections.map(c => c.name));
      
      if (collections.length === 0) {
        // Collection doesn't exist, create it
        console.log(`🗄️ [Database] Creating collection: ${this.collectionName}`);
        await this.db.createCollection(this.collectionName);
        console.log(`✅ Collection created: ${this.collectionName}`);
      } else {
        console.log(`✅ Collection exists: ${this.collectionName}`);
      }
      
      // Set the collection reference
      this.collection = this.db.collection(this.collectionName);
      console.log(`✅ Collection reference set: ${this.collectionName}`);
      
    } catch (error) {
      console.error(`❌ Failed to ensure collection exists: ${this.collectionName}`, error);
      throw error;
    }
  }

  /**
   * Check if database is connected
   */
  isDatabaseConnected() {
    return this.client && this.db && this.collection;
  }

  /**
   * Ensure database connection
   */
  async ensureDatabaseConnection() {
    if (!this.config.database) {
      return false;
    }

    // If not connected, try to initialize
    if (!this.isDatabaseConnected()) {
      try {
        await this.initializeDatabase();
        return this.isDatabaseConnected();
      } catch (error) {
        console.error('❌ Failed to ensure database connection:', error);
        return false;
      }
    }

    return true;
  }

  /**
   * Create database indexes for better performance
   */
  async createIndexes() {
    if (!this.collection || !this.dbOptions?.enableIndexes) {
      return;
    }

    try {
      console.log('🔧 Creating database indexes...');
      
      // Create compound index for common queries
      await this.collection.createIndex({
        timestamp: -1,
        level: 1,
        method: 1,
        statusCode: 1
      });
      
      // Create index for time-based queries
      await this.collection.createIndex({ timestamp: -1 });
      
      // Create index for level-based queries
      await this.collection.createIndex({ level: 1 });
      
      // Create index for method-based queries
      await this.collection.createIndex({ method: 1 });
      
      // Create index for status code queries
      await this.collection.createIndex({ statusCode: 1 });
      
      // Create index for URL/path queries
      await this.collection.createIndex({ url: 1 });
      await this.collection.createIndex({ path: 1 });
      
      // Create text index for search functionality
      await this.collection.createIndex({
        message: 'text',
        url: 'text',
        path: 'text'
      });
      
      // Create index for IP address queries (if enabled)
      if (this.dbOptions?.trackIPAddresses) {
        await this.collection.createIndex({ ip: 1 });
      }
      
      // Create index for user agent queries (if enabled)
      if (this.dbOptions?.trackUserAgents) {
        await this.collection.createIndex({ userAgent: 1 });
      }
      
      // Create TTL index for automatic cleanup (if enabled)
      if (this.dbOptions?.enableTTL) {
        await this.collection.createIndex(
          { timestamp: 1 }, 
          { expireAfterSeconds: (this.dbOptions.ttlDays || 30) * 24 * 60 * 60 }
        );
        console.log(`⏰ TTL index created for ${this.dbOptions.ttlDays || 30} days`);
      }
      
      console.log('✅ Database indexes created successfully');
      
    } catch (error) {
      console.error('❌ Failed to create database indexes:', error);
    }
  }

  /**
   * Load logs from database
   */
  async loadFromDatabase() {
    if (!this.collection) {
      return;
    }

    try {
      // Get recent logs from database
      const recentLogs = await this.collection
        .find({})
        .sort({ timestamp: -1 })
        .limit(this.config.maxMemoryLogs)
        .toArray();
      
      console.log(`🗄️ [Database] Loaded ${recentLogs.length} logs from database`);
      
      // Add to memory (in reverse order to maintain chronological order)
      for (const log of recentLogs.reverse()) {
        this.memoryLogs.push(log);
      }
      
      // Maintain memory limits
      if (this.memoryLogs.length > this.config.maxMemoryLogs) {
        this.memoryLogs = this.memoryLogs.slice(-this.config.maxMemoryLogs);
      }
      
    } catch (error) {
      console.error('❌ Failed to load logs from database:', error);
    }
  }

  /**
   * Add log to database
   */
  async addLog(logEntry) {
    // Call parent addLog first
    super.addLog(logEntry);
    
    // Store in database if enabled and available
    if (this.config.database && this.collection && !this.connectionFailed) {
      try {
        const enhancedLogEntry = {
          ...logEntry,
          instanceId: this.config.instanceId,
          persistent: this.config.enablePersistence,
          createdAt: new Date()
        };
        
        await this.collection.insertOne(enhancedLogEntry);
        
        // Update database metrics
        this.metrics.databaseOperations.writes++;
        
      } catch (error) {
        console.error('❌ Failed to store log in database:', error);
        this.metrics.databaseOperations.errors++;
        
        // If it's a connection error, stop trying
        if (error.name === 'MongoNotConnectedError' || error.name === 'MongoNetworkError') {
          console.warn('⚠️ Database connection lost, disabling database storage');
          this.connectionFailed = true;
        }
      }
    }
  }

  /**
   * Get logs from database with advanced filtering
   */
  async getLogsFromDatabase(options = {}) {
    if (!this.config.database || !this.collection) {
      return { logs: [], total: 0 };
    }

    try {
      const {
        limit = 50,
        offset = 0,
        level,
        method,
        status,
        search,
        startDate,
        endDate,
        route,
        instanceId,
        sortBy = 'timestamp',
        sortOrder = 'desc'
      } = options;

      // Build query
      const query = {};
      
      if (level) {
        query.level = level;
      }
      
      if (method) {
        query.method = method.toUpperCase();
      }
      
      if (status) {
        query.statusCode = { $regex: `^${status}` };
      }
      
      if (route) {
        query.$or = [
          { path: route },
          { url: route },
          { route: route }
        ];
      }
      
      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) {
          query.timestamp.$gte = new Date(startDate);
        }
        if (endDate) {
          query.timestamp.$lte = new Date(endDate);
        }
      }
      
      if (search) {
        query.$text = { $search: search };
      }
      
      if (instanceId) {
        query.instanceId = instanceId;
      }

      // Build sort
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute query
      const cursor = this.collection.find(query);
      const total = await this.collection.countDocuments(query);
      
      const logs = await cursor
        .sort(sort)
        .skip(offset)
        .limit(limit)
        .toArray();

      // Update database metrics
      this.metrics.databaseOperations.reads++;

      return {
        logs,
        total,
        offset,
        limit,
        hasMore: offset + limit < total
      };
      
    } catch (error) {
      console.error('❌ Failed to get logs from database:', error);
      this.metrics.databaseOperations.errors++;
      return { logs: [], total: 0, error: error.message };
    }
  }

  /**
   * Get aggregated metrics from database
   */
  async getAggregatedMetrics() {
    if (!this.config.database || !this.collection) {
      return {};
    }

    try {
      const pipeline = [
        {
          $group: {
            _id: null,
            totalLogs: { $sum: 1 },
            avgResponseTime: { $avg: '$responseTime' },
            minResponseTime: { $min: '$responseTime' },
            maxResponseTime: { $max: '$responseTime' },
            errorCount: {
              $sum: {
                $cond: [
                  { $gte: ['$statusCode', 400] },
                  1,
                  0
                ]
              }
            },
            successCount: {
              $sum: {
                $cond: [
                  { $lt: ['$statusCode', 400] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ];

      const result = await this.collection.aggregate(pipeline).toArray();
      
      if (result.length > 0) {
        const metrics = result[0];
        return {
          totalLogs: metrics.totalLogs,
          avgResponseTime: metrics.avgResponseTime || 0,
          minResponseTime: metrics.minResponseTime || 0,
          maxResponseTime: metrics.maxResponseTime || 0,
          errorRate: metrics.totalLogs > 0 ? (metrics.errorCount / metrics.totalLogs * 100) : 0,
          successRate: metrics.totalLogs > 0 ? (metrics.successCount / metrics.totalLogs * 100) : 0
        };
      }
      
      return {};
      
    } catch (error) {
      console.error('❌ Failed to get aggregated metrics:', error);
      return {};
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats() {
    if (!this.config.database || !this.db) {
      return { enabled: false };
    }

    try {
      const stats = await this.db.stats();
      const collectionStats = await this.collection.stats();
      
      return {
        enabled: true,
        database: {
          name: this.databaseName,
          collections: stats.collections,
          dataSize: stats.dataSize,
          storageSize: stats.storageSize,
          indexes: stats.indexes,
          indexSize: stats.indexSize
        },
        collection: {
          name: this.collectionName,
          count: collectionStats.count,
          size: collectionStats.size,
          avgObjSize: collectionStats.avgObjSize,
          storageSize: collectionStats.storageSize,
          indexes: collectionStats.nindexes,
          indexSize: collectionStats.totalIndexSize
        },
        operations: this.metrics.databaseOperations
      };
      
    } catch (error) {
      console.error('❌ Failed to get database stats:', error);
      return { enabled: false, error: error.message };
    }
  }

  /**
   * Backup database
   */
  async backupDatabase(backupPath) {
    if (!this.config.database || !this.collection) {
      throw new Error('Database not enabled');
    }

    try {
      const logs = await this.collection.find({}).toArray();
      const backupData = {
        timestamp: new Date().toISOString(),
        database: this.databaseName,
        collection: this.collectionName,
        count: logs.length,
        logs: logs
      };
      
      // Save backup to file
      const fs = await import('fs/promises');
      await fs.writeFile(backupPath, JSON.stringify(backupData, null, 2));
      
      console.log(`💾 [Database] Backup created: ${backupPath} (${logs.length} logs)`);
      
      return backupData;
      
    } catch (error) {
      console.error('❌ Failed to backup database:', error);
      throw error;
    }
  }

  /**
   * Restore database from backup
   */
  async restoreDatabase(backupPath) {
    if (!this.config.database || !this.collection) {
      throw new Error('Database not enabled');
    }

    try {
      const fs = await import('fs/promises');
      const backupData = JSON.parse(await fs.readFile(backupPath, 'utf8'));
      
      // Clear existing data
      await this.collection.deleteMany({});
      
      // Insert backup data
      if (backupData.logs && backupData.logs.length > 0) {
        await this.collection.insertMany(backupData.logs);
      }
      
      console.log(`🔄 [Database] Restored from backup: ${backupPath} (${backupData.logs?.length || 0} logs)`);
      
      return backupData;
      
    } catch (error) {
      console.error('❌ Failed to restore database:', error);
      throw error;
    }
  }

  /**
   * Override shutdown to close database connection
   */
  async shutdown() {
    console.log('🛑 Database LogStore shutting down...');
    
    // Close database connection if it's a MongoClient
    if (this.client && this.client.close && typeof this.client.close === 'function') {
      await this.client.close();
    } else if (this.client) {
      // For Db objects from Mongoose, we don't need to close them
      console.log('✅ Database connection managed by Mongoose (no need to close)');
    }
    
    // Call parent shutdown
    await super.shutdown();
  }
} 