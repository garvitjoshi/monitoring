import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { LogStore } from './utils/logStore/index.js';
import { DistributedMonitoringCluster } from './solutions/distributedSetup.js';
import { monitoringMiddleware } from './middleware/index.js';
import { PluginManager } from './plugins/base.js';
import { AlertingPlugin } from './plugins/alerting.js';
import { MLAnalyticsPlugin } from './plugins/ml-analytics.js';
import setupRoutes from './routes/index.js';
import consoleCapture from './utils/consoleCapture.js';
import { execSync } from 'child_process';
import fs from 'fs';
import { getMonitoringConfig } from './config.js';
import monitoringDatabase from './database.js';
import { tryCatch } from './utils/tryCatch.js';

// Phase 1: Import optimization modules
import { MemoryManager } from './utils/optimization/memoryManager.js';
import { PerformanceOptimizer } from './utils/optimization/performanceOptimizer.js';

// Phase 2: Import database optimization module
import { DatabaseOptimizer } from './utils/optimization/databaseOptimizer.js';

// Phase 3: Import real-time optimization module
import { RealTimeOptimizer } from './utils/optimization/realTimeOptimizer.js';

// Phase 4: Import advanced analytics module
import { AdvancedAnalytics } from './utils/optimization/advancedAnalytics.js';

// Phase 5: Import security optimization module
import { SecurityOptimizer } from './utils/optimization/securityOptimizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Smart Enterprise Monitoring Service
 * Auto-detects configuration level from environment variables:
 * - Level 3: MongoDB + Redis (Enterprise Scale)
 * - Level 2: File Persistence 
 * - Level 1: In-Memory (Fallback)
 * 
 * Phase 1 Optimizations:
 * - Advanced memory management
 * - Performance optimization
 * - Adaptive sampling
 * - Intelligent caching
 * 
 * Phase 2 Optimizations:
 * - Database connection pooling
 * - Query optimization and caching
 * - Index suggestions and management
 * - Database performance monitoring
 * 
 * Phase 3 Optimizations:
 * - WebSocket connection pooling and management
 * - Server-Sent Events (SSE) optimization
 * - Real-time data streaming with compression
 * - Connection health monitoring
 * - Message batching and throttling
 * - Fallback mechanisms
 */
class MonitoringService {
  constructor(options = {}) {
    console.log('🔍 [Monitoring] Constructor called with options:', {
      excludeApiPatterns: options.excludeApiPatterns,
      projectName: options.projectName
    });
    
    // Use injected config or fall back to default
    const injectedConfig = options.config || getMonitoringConfig();
    
    this.config = {
      basePath: options.basePath || injectedConfig.route,
      autoBuilt: options.autoBuilt || false,
      logStore: options.logStore || null,
      cluster: options.cluster || null,
      adminAuth: options.adminAuth || null,
      redisPrefix: options.redisPrefix || injectedConfig.redisPrefix,
      projectName: options.projectName || injectedConfig.projectName,
      verbose: options.verbose !== undefined ? options.verbose : injectedConfig.verbose,
      database: options.database || null,
      instanceIsolation: options.instanceIsolation !== undefined ? options.instanceIsolation : false,
      level: options.level || null, // Add level to config
      forceMongoDBOnly: options.forceMongoDBOnly || false, // Add forceMongoDBOnly to config
      // API tracking configuration - track all by default, exclude specific patterns
      excludeApiPatterns: options.excludeApiPatterns || null,
      // Mongoose connection for shared database usage
      mongooseConnection: options.mongooseConnection || null
    };
    
    console.log('🔍 [Monitoring] Config after setup:', {
      excludeApiPatterns: this.config.excludeApiPatterns
    });
    
    this.router = express.Router();
    this.logStore = null;
    this.cluster = null;
    this.pluginManager = new PluginManager();
    this.level = 'unknown';
    this.isDevelopment = process.env.NODE_ENV !== 'production';
    
    // Server restart detection
    this.startTime = new Date().toISOString();
    this.instanceId = injectedConfig.instanceId || `${this.config.projectName}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Phase 1: Initialize optimization modules (only if not disabled)
    if (!options.disableOptimizations) {
      this.memoryManager = new MemoryManager({
        heapThreshold: 0.8,
        adaptiveSampling: true,
        leakDetection: true,
        ...options.memory
      });
      
      this.performanceOptimizer = new PerformanceOptimizer({
        enableCache: true,
        batchSize: 100,
        slowQueryThreshold: 1000,
        ...options.performance
      });
      
      // Phase 2: Initialize database optimizer
      this.databaseOptimizer = new DatabaseOptimizer({
        maxConnections: 10,
        minConnections: 2,
        enableQueryCache: true,
        slowQueryThreshold: 1000,
        enableIndexSuggestions: true,
        ...options.database
      });
      
      // Phase 3: Initialize real-time optimizer
      this.realTimeOptimizer = new RealTimeOptimizer({
        maxConnections: 100,
        enableCompression: true,
        enableBatching: true,
        enableFallback: true,
        ...options.realTime
      });

      // Phase 4: Initialize advanced analytics
      this.advancedAnalytics = new AdvancedAnalytics({
        enableML: true,
        enableAnomalyDetection: true,
        enableBusinessMetrics: true,
        enableTrendAnalysis: true,
        ...options.advancedAnalytics
      });

      // Phase 5: Initialize security optimizer
      this.securityOptimizer = new SecurityOptimizer({
        enableRateLimit: true,
        enableAuth: true,
        enableSecurityMonitoring: true,
        enableIPBlocking: true,
        enableDataSanitization: true,
        enableDDoSProtection: true,
        ...options.security
      });
    } else {
      console.log('🔍 [Monitoring] Optimizations disabled in constructor');
      this.memoryManager = null;
      this.performanceOptimizer = null;
      this.databaseOptimizer = null;
      this.realTimeOptimizer = null;
      this.advancedAnalytics = null;
      this.securityOptimizer = null;
    }
  }

  /**
   * Smart configuration detection and setup
   */
  async initialize() {
    try {
      const detectedLevel = await this.detectConfigurationLevel();
      
      // Use explicitly set level if provided, otherwise use detected level
      if (this.config.level) {
        this.level = this.config.level;
      } else {
        this.level = detectedLevel;
      }
      
      console.log('🔍 [Monitoring] Configuration level:', this.level);
      const dbConfig = this.getDatabaseConfig();
      console.log('🔍 [Monitoring] Database config:', {
        type: dbConfig.type,
        database: dbConfig.database,
        collection: dbConfig.collection,
        mongooseConnection: dbConfig.mongooseConnection ? 'provided' : 'not provided'
      });
      
      // Setup monitoring based on detected level
      await this.setupByLevel(this.level);
      
      // Initialize optimization modules (can be disabled for testing)
      if (!this.config.disableOptimizations) {
        await this.initializeOptimizations();
        await this.initializeDatabaseOptimizations();
        await this.initializeRealTimeOptimizations();
        await this.initializeAdvancedAnalyticsOptimizations();
        await this.initializeSecurityOptimizations();
        
        // Setup event listeners for optimization modules
        this.setupOptimizationListeners();
      } else {
        console.log('🔍 [Monitoring] Optimizations disabled for testing');
      }
      
      // Setup routes
      await this.setupRoutes();
      
      // Start console capture for terminal logs
      consoleCapture.start();
      
      // Ensure React dashboard is built
      this.ensureReactBuild();
      
      // Log server start event
      await this.logServerEvent('start');
      
    } catch (error) {
      console.error('❌ Failed to initialize monitoring:', error);
      throw error;
    }
  }

  /**
   * Phase 1: Initialize optimization modules
   */
  async initializeOptimizations() {
    try {
      // Check if optimization modules are disabled
      if (!this.memoryManager || !this.performanceOptimizer) {
        console.log('🔍 [Monitoring] Skipping optimization initialization - modules disabled');
        return;
      }
      
      // Initialize memory manager
      await this.memoryManager.initialize();
      
      // Initialize performance optimizer
      await this.performanceOptimizer.initialize();
      
      // Set up event listeners for optimization feedback
      this.setupOptimizationListeners();
      
    } catch (error) {
      console.error('❌ Failed to initialize optimizations:', error);
      // Continue without optimizations
    }
  }

  /**
   * Phase 2: Initialize database optimizations
   */
  async initializeDatabaseOptimizations() {
    try {
      // Check if database optimizer is disabled
      if (!this.databaseOptimizer) {
        console.log('🔍 [Monitoring] Skipping database optimization initialization - module disabled');
        return;
      }
      
      // Initialize database optimizer
      await this.databaseOptimizer.initialize();
      
      // Set up database optimization event listeners
      this.setupDatabaseOptimizationListeners();
      
    } catch (error) {
      console.error('❌ Failed to initialize database optimizations:', error);
      // Continue without database optimizations
    }
  }

  /**
   * Phase 3: Initialize real-time optimizations
   */
  async initializeRealTimeOptimizations() {
    try {
      // Check if real-time optimizer is disabled
      if (!this.realTimeOptimizer) {
        console.log('🔍 [Monitoring] Skipping real-time optimization initialization - module disabled');
        return;
      }
      
      // Initialize real-time optimizer
      await this.realTimeOptimizer.initialize();
      
      // Set up real-time optimization event listeners
      this.setupRealTimeOptimizationListeners();
      
    } catch (error) {
      console.error('❌ Failed to initialize real-time optimizations:', error);
      // Continue without real-time optimizations
    }
  }

  /**
   * Phase 4: Initialize advanced analytics optimizations
   */
  async initializeAdvancedAnalyticsOptimizations() {
    try {
      // Check if advanced analytics is disabled
      if (!this.advancedAnalytics) {
        console.log('🔍 [Monitoring] Skipping advanced analytics initialization - module disabled');
        return;
      }
      
      // Initialize advanced analytics
      await this.advancedAnalytics.initialize();
      
      // Set up advanced analytics event listeners
      this.setupAdvancedAnalyticsListeners();
      
    } catch (error) {
      console.error('❌ Failed to initialize advanced analytics optimizations:', error);
      // Continue without advanced analytics optimizations
    }
  }

  /**
   * Phase 5: Initialize security optimizations
   */
  async initializeSecurityOptimizations() {
    try {
      // Check if security optimizer is disabled
      if (!this.securityOptimizer) {
        console.log('🔍 [Monitoring] Skipping security optimization initialization - module disabled');
        return;
      }
      
      // Initialize security optimizer
      await this.securityOptimizer.initialize();
      
      // Set up security event listeners
      this.setupSecurityListeners();
      
    } catch (error) {
      console.error('❌ Failed to initialize security optimizations:', error);
      // Continue without security optimizations
    }
  }

  /**
   * Setup optimization event listeners
   */
  setupOptimizationListeners() {
    // Check if optimization modules are disabled
    if (!this.memoryManager || !this.performanceOptimizer) {
      console.log('🔍 [Monitoring] Skipping optimization listeners setup - modules disabled');
      return;
    }
    
    // Memory manager events
    this.memoryManager.on('memoryWarning', (warning) => {
      console.warn('🧠 Memory warning:', warning);
      this.logError({
        type: 'memory_warning',
        message: warning.message,
        usage: warning.usage
      });
    });
    
    this.memoryManager.on('samplingRateChanged', (change) => {
      // console.log(`📊 Sampling rate changed: ${(change.from * 100).toFixed(1)}% → ${(change.to * 100).toFixed(1)}%`);
      // Update logStore sampling rate if available
      if (this.logStore && typeof this.logStore.setSamplingRate === 'function') {
        this.logStore.setSamplingRate(change.to);
      }
    });
    
    // Performance optimizer events
    this.performanceOptimizer.on('performanceWarning', (warning) => {
      console.warn('⚡ Performance warning:', warning);
      this.logError({
        type: 'performance_warning',
        message: warning.message,
        stats: warning
      });
    });
    
    this.performanceOptimizer.on('slowQuery', (query) => {
      // console.warn(`🐌 Slow query detected: ${query.duration}ms`);
      this.logError({
        type: 'slow_query',
        message: `Slow query: ${query.duration}ms`,
        query: query
      });
    });
  }

  /**
   * Setup database optimization event listeners
   */
  setupDatabaseOptimizationListeners() {
    // Check if database optimizer is disabled
    if (!this.databaseOptimizer) {
      console.log('🔍 [Monitoring] Skipping database optimization listeners setup - module disabled');
      return;
    }
    
    // Database optimizer events
    this.databaseOptimizer.on('queryCached', (data) => {
      // console.log(`💾 Query cached: ${data.queryId}`);
    });
    
    this.databaseOptimizer.on('slowQuery', (query) => {
      // console.warn(`🐌 Slow database query: ${query.duration}ms`);
      this.logError({
        type: 'slow_database_query',
        message: `Slow database query: ${query.duration}ms`,
        query: query
      });
    });
    
    this.databaseOptimizer.on('queryError', (error) => {
      // console.error(`❌ Database query error: ${error.error}`);
      this.logError({
        type: 'database_query_error',
        message: error.error,
        query: error.query
      });
    });
    
    this.databaseOptimizer.on('performanceWarning', (warning) => {
      // console.warn(`⚠️ Database performance warning: ${warning.type}`);
      this.logError({
        type: 'database_performance_warning',
        message: warning.type,
        warning: warning
      });
    });
    
    this.databaseOptimizer.on('indexAnalysis', (analysis) => {
      // console.log(`🔍 Index analysis completed: ${analysis.suggestions.length} suggestions`);
    });
  }

  /**
   * Setup real-time optimization event listeners
   */
  setupRealTimeOptimizationListeners() {
    // Check if real-time optimizer is disabled
    if (!this.realTimeOptimizer) {
      console.log('🔍 [Monitoring] Skipping real-time optimization listeners setup - module disabled');
      return;
    }
    
    // Real-time optimizer events
    this.realTimeOptimizer.on('connectionEstablished', (connection) => {
      // console.log(`🔗 Real-time connection established: ${connection.id}`);
    });
    
    this.realTimeOptimizer.on('sseEstablished', (connection) => {
      // console.log(`📡 SSE connection established: ${connection.id}`);
    });
    
    this.realTimeOptimizer.on('messageSent', (data) => {
      // console.log(`📤 Real-time message sent: ${data.connectionId}`);
    });
    
    this.realTimeOptimizer.on('messageReceived', (data) => {
      // console.log(`📥 Real-time message received: ${data.connectionId}`);
    });
    
    this.realTimeOptimizer.on('connectionError', (data) => {
      // console.error(`❌ Real-time connection error: ${data.connectionId}`);
      this.logError({
        type: 'realtime_connection_error',
        message: `Connection error: ${data.connectionId}`,
        error: data.error
      });
    });
    
    this.realTimeOptimizer.on('performanceWarning', (warning) => {
      // console.warn(`⚠️ Real-time performance warning: ${warning.type}`);
      this.logError({
        type: 'realtime_performance_warning',
        message: warning.type,
        warning: warning
      });
    });
    
    this.realTimeOptimizer.on('fallbackUsed', (data) => {
      // console.log(`🔄 Real-time fallback used: ${data.connectionId}`);
    });
  }

  /**
   * Setup advanced analytics event listeners
   */
  setupAdvancedAnalyticsListeners() {
    // Check if advanced analytics is disabled
    if (!this.advancedAnalytics) {
      console.log('🔍 [Monitoring] Skipping advanced analytics listeners setup - module disabled');
      return;
    }
    
    // Advanced analytics events
    this.advancedAnalytics.on('modelUpdated', (data) => {
      // console.log(`🤖 ML model updated: ${data.metricType}, accuracy: ${(data.accuracy * 100).toFixed(1)}%`);
    });
    
    this.advancedAnalytics.on('anomalyDetected', (anomaly) => {
      // console.warn(`🚨 Anomaly detected: ${anomaly.metric} = ${anomaly.value} (severity: ${anomaly.severity})`);
      this.logError({
        type: 'anomaly_detected',
        message: `Anomaly in ${anomaly.metric}`,
        anomaly: anomaly
      });
    });
    
    this.advancedAnalytics.on('predictionMade', (prediction) => {
      // console.log(`🔮 Prediction made: ${prediction.metricType} = ${prediction.predictedValue.toFixed(2)}`);
    });
    
    this.advancedAnalytics.on('businessMetricUpdated', (data) => {
      // console.log(`📊 Business metric updated: ${data.metric} = ${data.value} (target: ${data.target})`);
    });
    
    this.advancedAnalytics.on('trendsAnalyzed', (data) => {
      // console.log(`📈 Trends analyzed: ${Object.keys(data.trends).length} metrics, ${data.recommendations.length} recommendations`);
    });
    
    this.advancedAnalytics.on('insightsGenerated', (insights) => {
      // console.log(`🧠 Generated ${insights.length} predictive insights`);
    });
  }

  /**
   * Setup security event listeners
   */
  setupSecurityListeners() {
    // Check if security optimizer is disabled
    if (!this.securityOptimizer) {
      console.log('🔍 [Monitoring] Skipping security listeners setup - module disabled');
      return;
    }
    
    // Security optimizer events
    this.securityOptimizer.on('requestBlocked', (data) => {
      // console.log(`🚫 Request blocked: ${data.ip} (${data.reason})`);
    });
    
    this.securityOptimizer.on('rateLimitExceeded', (data) => {
      // console.warn(`⚠️ Rate limit exceeded: ${data.ip} on ${data.endpoint}`);
    });
    
    this.securityOptimizer.on('authSuccess', (data) => {
      // console.log(`🔐 Authentication successful: ${data.ip} (${data.method})`);
    });
    
    this.securityOptimizer.on('authFailed', (data) => {
      // console.warn(`⚠️ Authentication failed: ${data.ip} (${data.reason})`);
    });
    
    this.securityOptimizer.on('ipBlocked', (data) => {
      // console.log(`🚫 IP blocked: ${data.ip} (${data.reason})`);
    });
    
    this.securityOptimizer.on('threatDetected', (threats) => {
      // console.error(`🚨 Threats detected: ${threats.length} threats`);
      this.logError({
        type: 'security_threat',
        message: `Detected ${threats.length} security threats`,
        threats: threats
      });
    });
    
    this.securityOptimizer.on('ddosDetected', (data) => {
      // console.error(`🚨 DDoS attack detected: ${data.totalRequests} requests`);
      this.logError({
        type: 'ddos_attack',
        message: `DDoS attack detected`,
        data: data
      });
    });
    
    this.securityOptimizer.on('metricsUpdated', (data) => {
      // console.log(`📊 Security metrics updated: ${data.activeSessions} sessions, ${data.blockedIPs} blocked IPs`);
    });
  }

  /**
   * Detect the appropriate configuration level based on environment
   */
  async detectConfigurationLevel() {
    console.log('🔍 Checking configuration for Level 3...');
    console.log(`MONGODB_URL: ${process.env.MONGODB_URL ? 'SET' : 'NOT SET'}`);
    console.log(`REDIS_URL: ${process.env.REDIS_URL ? 'SET' : 'NOT SET'}`);
    console.log(`Config database: ${this.config.database ? 'PROVIDED' : 'NOT PROVIDED'}`);
    
    // Check for enterprise-level setup (MongoDB + Redis)
    if ((process.env.MONGODB_URL && process.env.REDIS_URL) || this.config.database) {
      console.log('✅ Level 3 detected: MongoDB + Redis available or database config provided');
      return 'level3';
    }
    
    // Check for persistence setup (file-based)
    if (await this.canWriteFiles()) {
      console.log('✅ Level 2 detected: File persistence available');
      return 'level2';
    }
    
    // Fallback to in-memory
    console.log('⚠️ Level 1 detected: In-memory fallback');
    return 'level1';
  }

  /**
   * Setup monitoring based on detected level
   */
  async setupByLevel(level) {
    console.log('🔧 Setting up monitoring for level:', level);
    
    // Convert numeric level to string format
    const levelString = typeof level === 'number' ? `level${level}` : level;
    console.log('🔧 Using level string:', levelString);
    
    switch (levelString) {
      case 'level3':
        console.log('🏢 Calling setupLevel3Enterprise...');
        await this.setupLevel3Enterprise();
        break;
      case 'level2':
        console.log('💾 Calling setupLevel2Persistence...');
        await this.setupLevel2Persistence();
        break;
      case 'level1':
      default:
        console.log('🧠 Calling setupLevel1Memory...');
        await this.setupLevel1Memory();
        break;
    }
    
    console.log('✅ Setup completed for level:', levelString);
  }

  /**
   * Enterprise setup with MongoDB and Redis
   */
  async setupLevel3Enterprise() {
    try {
      // console.log('🏢 Setting up Level 3 Enterprise monitoring...');
      
      // Check if we have an existing Mongoose connection from config
      const dbConfig = this.getDatabaseConfig();
      let dbConnected = false;
      
      if (dbConfig.mongooseConnection) {
        // Use existing Mongoose connection
        dbConnected = monitoringDatabase.setConnection(dbConfig.mongooseConnection);
        console.log('✅ Using existing Mongoose connection for monitoring');
      } else {
        // Try to create new connection
        console.log('📊 Connecting to MongoDB...');
        dbConnected = await monitoringDatabase.connect();
      }
      
      if (!dbConnected) {
        console.warn('⚠️ MongoDB connection failed, falling back to Level 2 persistence');
        await this.setupLevel2Persistence();
        return;
      }
      
      // Setup distributed cluster
      // console.log('🌐 Setting up Redis cluster...');
      this.cluster = new DistributedMonitoringCluster({
        redisUrl: process.env.REDIS_URL,
        projectName: this.config.projectName,
        instanceId: this.instanceId
      });
      
      await this.cluster.initialize();
      // console.log('✅ Redis cluster initialized');
      
      // Determine database configuration based on monitoring level and options
      const databaseConfig = this.getDatabaseConfig();
      // console.log(`🗄️ Using database: ${databaseConfig.database}`);
      // console.log(`🔍 Monitoring level: ${this.level}`);
      // console.log(`�� Instance isolation: ${this.config.instanceIsolation ? 'ENABLED' : 'DISABLED'}`);
      
      // Setup persistent log store with MongoDB
      console.log('💾 Setting up MongoDB-based log store...');
      console.log('🔍 [Level3] Database config being passed:', databaseConfig);
      this.logStore = new LogStore({
        enablePersistence: false, // Disable file persistence for level 3 (MongoDB only)
        enableDistributed: true,
        redisUrl: process.env.REDIS_URL,
        instanceId: this.instanceId,
        database: databaseConfig,
        maxMemoryLogs: 5000,
        maxArchiveLogs: 100000,
        flushInterval: 15000,
        enableCompression: true,
        enableSampling: false, // Disable sampling for testing
        samplingRate: 1.0, // 100% capture rate
        // Level 3: Enable cross-instance log sharing
        enableCrossInstanceLogs: this.level === 'level3' && !this.config.instanceIsolation,
        // Force MongoDB-only storage
        forceMongoDBOnly: this.config.forceMongoDBOnly || false
      });
      
      await this.logStore.initialize();
      // console.log('✅ LogStore initialized');
      
      // Initialize plugin manager
      await this.pluginManager.initializeAll();
      // console.log('✅ Plugin manager initialized');
      
      // Register default plugins
      const alertingPlugin = new AlertingPlugin({
        errorRateThreshold: 0.05,
        responseTimeThreshold: 2000,
        alertCooldown: 300000
      });
      this.pluginManager.register(alertingPlugin);
      
      // Register ML analytics plugin
      const mlAnalyticsPlugin = new MLAnalyticsPlugin({
        anomalyThreshold: 2.5,
        predictionWindow: 60,
        trainingDataSize: 1000,
        updateInterval: 300000
      });
      this.pluginManager.register(mlAnalyticsPlugin);
      
      // console.log('✅ Enterprise monitoring cluster initialized');
      // console.log('✅ MongoDB-based log store initialized');
      // console.log('✅ Level 3 monitoring setup complete');
      
    } catch (error) {
      console.error('❌ Failed to setup Level 3 Enterprise monitoring:', error);
      console.log('🔄 Falling back to Level 2 persistence...');
      await this.setupLevel2Persistence();
    }
  }

  /**
   * File-based persistence setup
   */
  async setupLevel2Persistence() {
    try {
      // If forceMongoDBOnly is true, skip file persistence
      if (this.config.forceMongoDBOnly) {
        // console.log('🗄️ Force MongoDB-only mode: Skipping file persistence setup');
        await this.setupLevel1Memory();
        return;
      }
      
      const logDir = path.join(process.cwd(), 'logs', 'monitoring');
      
      // Ensure log directory exists
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      
      this.logStore = new LogStore({
        enablePersistence: true,
        persistenceDir: logDir,
        maxMemoryLogs: 10000,
        maxArchiveLogs: 50000
      });
      
      await this.logStore.initialize();
      
      // console.log('💾 Persistent monitoring storage initialized');
      
    } catch (error) {
      console.error('Failed to setup persistent monitoring:', error);
      throw error;
    }
  }

  /**
   * In-memory setup (fallback)
   */
  async setupLevel1Memory() {
    this.logStore = new LogStore(1000);
    // console.log('🧠 In-memory monitoring storage initialized');
  }

  /**
   * Log server events (startup, shutdown, etc.)
   */
  async logServerEvent(eventType) {
    const event = {
      type: eventType,
      timestamp: new Date().toISOString(),
      instanceId: this.instanceId,
      level: this.level,
      config: {
        projectName: this.config.projectName,
        basePath: this.config.basePath
      }
    };
    
    if (this.logStore) {
      await this.logStore.addLog({
        level: 'system',
        message: `Server ${eventType}`,
        timestamp: new Date().toISOString(),
        method: 'SYSTEM',
        url: `/system/${eventType}`,
        path: `/system/${eventType}`,
        statusCode: 200,
        responseTime: 0,
        instanceId: this.instanceId,
        source: 'system',
        data: event
      });
    }
    
    if (this.cluster && typeof this.cluster.broadcastEvent === 'function') {
      await this.cluster.broadcastEvent(event);
    }
  }

  /**
   * Check if we can write files for persistence
   */
  async canWriteFiles() {
    try {
      const testDir = path.join(process.cwd(), 'logs', 'monitoring');
      if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
      }
      
      const testFile = path.join(testDir, '.test');
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get database configuration based on monitoring level and options
   */
  getDatabaseConfig() {
    // If database is explicitly configured in options, use it
    if (this.config.database) {
      return {
        type: 'mongodb',
        mongooseConnection: this.config.database.mongooseConnection || null,
        collection: this.config.database.collection || 'monitoring_logs',
        database: this.config.database.database || 'sherlock-monitoring',
        options: this.config.database.options || {}
      };
    }
    
    // Level 3: Use shared database for cross-instance logs
    if (this.level === 'level3' && !this.config.instanceIsolation) {
      return {
        type: 'mongodb',
        url: process.env.MONGODB_URL || 'mongodb://localhost:27017',
        database: process.env.MONITORING_DATABASE || 'sherlock-monitoring',
        collection: 'monitoring_logs',
        options: {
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
        }
      };
    }
    
    // Level 1/2 or Level 3 with isolation: Use instance-specific database
    const instanceDb = `${this.config.projectName}-${this.instanceId}`;
    return {
      type: 'mongodb',
      url: process.env.MONGODB_URL || 'mongodb://localhost:27017',
      database: instanceDb,
      collection: 'monitoring_logs',
      options: {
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
      }
    };
  }

  /**
   * Get human-readable configuration description
   */
  getConfigDescription(level) {
    const descriptions = {
      'level3': 'Enterprise (MongoDB + Redis)',
      'level2': 'Persistent (File-based)',
      'level1': 'In-Memory',
      'fallback': 'Emergency Fallback'
    };
    
    return descriptions[level] || 'Unknown';
  }

  /**
   * Setup monitoring routes
   */
  async setupRoutes() {
    // Setup API routes
    const apiRouter = setupRoutes(this.logStore, this.cluster);
    this.router.use('/', apiRouter);
    
    // Serve static dashboard files
    const dashboardPath = path.join(__dirname, '..', 'frontend', 'react-dashboard', 'build');
    
    if (fs.existsSync(dashboardPath)) {
      this.router.use('/', express.static(dashboardPath));
      
      // Enable React Router catch-all for client-side routing
      this.router.get('/*', (req, res) => {
        res.sendFile(path.join(dashboardPath, 'index.html'));
      });
    }
  }

  /**
   * Ensure React dashboard is built
   */
  ensureReactBuild() {
    if (this.config.autoBuilt) {
      return;
    }
    
    const dashboardPath = path.join(__dirname, '..', 'frontend', 'react-dashboard');
    const buildPath = path.join(dashboardPath, 'build');
    
    if (!fs.existsSync(buildPath)) {
      // console.log('🔨 Building React dashboard...');
      
      try {
        // Check if we're in a development environment
        if (this.isDevelopment) {
          // console.log('⚠️  Dashboard not built. Run "npm run build" to build the dashboard.');
          return;
        }
        
        // Build the dashboard
        execSync('npm run build', { 
          cwd: dashboardPath, 
          stdio: 'pipe' 
        });
        
        // console.log('✅ React dashboard built successfully');
        
      } catch (error) {
        console.error('❌ Failed to build React dashboard:', error.message);
        console.log('💡 You can run the dashboard separately with: npm run dev:frontend');
      }
    }
  }

  /**
   * Get monitoring middleware
   */
  getMiddleware() {
    console.log('🔍 [Monitoring] Creating middleware with config:', {
      excludeApiPatterns: this.config.excludeApiPatterns
    });
    return monitoringMiddleware(this.logStore, this.config);
  }

  /**
   * Get monitoring router
   */
  getRouter() {
    return this.router;
  }

  /**
   * Create a monitoring service instance
   * This is useful when you want to manage the service manually
   */
  static async create(options = {}) {
    const monitoringService = new MonitoringService(options);
    await monitoringService.initialize();
    return monitoringService;
  }

  /**
   * Static method to integrate monitoring into an Express app
   * @deprecated Use createAndIntegrate() instead for clearer API
   */
  static async integrate(app, options = {}) {
    return this.createAndIntegrate(app, options);
  }

  /**
   * Create a monitoring service and integrate it into an Express app
   * This is the recommended way to use the monitoring service
   */
  static async createAndIntegrate(app, options = {}) {
    console.log('🔍 [Monitoring] Creating and integrating monitoring service...');
    console.log('🔍 [Monitoring] Options:', {
      projectName: options.projectName,
      basePath: options.basePath,
      level: options.level,
      verbose: options.verbose,
      instanceIsolation: options.instanceIsolation,
      database: {
        collection: options.database?.collection,
        mongooseConnection: options.database?.mongooseConnection ? 'connected' : 'not provided'
      }
    });
    
    // Create the monitoring service instance
    const monitoringService = new MonitoringService(options);
    
    // Initialize the monitoring service
    await monitoringService.initialize();
    
    // Store monitoring service instance in app.locals for route access
    app.locals.monitoringService = monitoringService;
    
    // Add monitoring middleware to the Express app
    app.use(monitoringService.getMiddleware());
    
    // Mount monitoring routes to the Express app
    app.use(monitoringService.config.basePath, monitoringService.getRouter());
    
    // Setup graceful shutdown
    const shutdown = async () => {
      if (monitoringService.cluster) {
        await monitoringService.cluster.shutdown();
      }
      
      if (monitoringService.logStore) {
        await monitoringService.logStore.shutdown();
      }
      
      // Phase 1: Shutdown optimization modules
      if (monitoringService.memoryManager) {
        await monitoringService.memoryManager.shutdown();
      }
      
      if (monitoringService.performanceOptimizer) {
        await monitoringService.performanceOptimizer.shutdown();
      }
      
      // Phase 2: Shutdown database optimization modules
      if (monitoringService.databaseOptimizer) {
        await monitoringService.databaseOptimizer.shutdown();
      }
      
      // Phase 3: Shutdown real-time optimization modules
      if (monitoringService.realTimeOptimizer) {
        await monitoringService.realTimeOptimizer.shutdown();
      }
      
      // Phase 4: Shutdown advanced analytics modules
      if (monitoringService.advancedAnalytics) {
        await monitoringService.advancedAnalytics.shutdown();
      }
      
      // Phase 5: Shutdown security modules
      if (monitoringService.securityOptimizer) {
        await monitoringService.securityOptimizer.shutdown();
      }
      
      await monitoringService.logServerEvent('shutdown');
    };
    
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
    
    return monitoringService;
  }

  /**
   * Get monitoring status
   */
  getStatus() {
    return {
      level: this.level,
      instanceId: this.instanceId,
      startTime: this.startTime,
      config: this.config,
      logStore: this.logStore ? 'active' : 'inactive',
      cluster: this.cluster ? 'active' : 'inactive',
      // Phase 1: Add optimization status
      optimizations: {
        memoryManager: this.memoryManager ? 'active' : 'inactive',
        performanceOptimizer: this.performanceOptimizer ? 'active' : 'inactive',
        // Phase 2: Add database optimization status
        databaseOptimizer: this.databaseOptimizer ? 'active' : 'inactive',
        // Phase 3: Add real-time optimization status
        realTimeOptimizer: this.realTimeOptimizer ? 'active' : 'inactive',
        // Phase 4: Add advanced analytics status
        advancedAnalytics: this.advancedAnalytics ? 'active' : 'inactive',
        // Phase 5: Add security optimization status
        securityOptimizer: this.securityOptimizer ? 'active' : 'inactive'
      }
    };
  }

  /**
   * Get health information
   */
  healthInfo() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Date.now() - new Date(this.startTime).getTime(),
      ...this.getStatus(),
      // Phase 1: Add optimization health info
      optimizations: {
        memory: this.memoryManager ? this.memoryManager.getMemoryStats() : null,
        performance: this.performanceOptimizer ? this.performanceOptimizer.getPerformanceStats() : null,
        // Phase 2: Add database optimization health info
        database: this.databaseOptimizer ? this.databaseOptimizer.getDatabaseStats() : null,
        // Phase 3: Add real-time optimization health info
        realTime: this.realTimeOptimizer ? this.realTimeOptimizer.getRealTimeStats() : null,
        // Phase 4: Add advanced analytics health info
        advancedAnalytics: this.advancedAnalytics ? this.advancedAnalytics.getAnalyticsStats() : null,
        // Phase 5: Add security optimization health info
        security: this.securityOptimizer ? this.securityOptimizer.getSecurityStats() : null
      }
    };
  }

  /**
   * Log server start with port information
   */
  logServerStart(port) {
    const message = `🚀 Server started on port ${port}`;
    // console.log(message);
    
    if (this.logStore) {
      this.logStore.addLog({ 
        level: 'info',
        message, 
        port, 
        timestamp: new Date().toISOString(),
        method: 'SERVER_START',
        url: `/server-start`,
        path: `/server-start`,
        statusCode: 200,
        responseTime: 0
      });
    }
  }

  /**
   * Log error with context
   */
  logError(errorLog) {
    const enhancedError = {
      ...errorLog,
      instanceId: this.instanceId,
      level: this.level,
      timestamp: new Date().toISOString()
    };
    
    if (this.logStore) {
      this.logStore.addLog({
        level: 'error',
        ...enhancedError,
        method: 'ERROR',
        url: `/error`,
        path: `/error`,
        statusCode: 500,
        responseTime: 0
      });
    }
    
    // Safely call cluster broadcast if method exists
    if (this.cluster && typeof this.cluster.broadcastError === 'function') {
      try {
        this.cluster.broadcastError(enhancedError);
      } catch (error) {
        // console.warn('Failed to broadcast error to cluster:', error.message);
      }
    }
  }

  /**
   * Log with level and data
   */
  log(level, data) {
    if (this.logStore) {
      this.logStore.addLog({
        level,
        ...data,
        method: 'LOG',
        url: `/log`,
        path: `/log`,
        statusCode: 200,
        responseTime: 0
      });
    }
  }
}

// Export the main class and utilities
export { MonitoringService };
export { LogStore } from './utils/logStore/index.js';
export { DistributedMonitoringCluster } from './solutions/distributedSetup.js';
export { monitoringMiddleware } from './middleware/index.js';
export { tryCatch} from './utils/tryCatch.js';
export { default as consoleCapture } from './utils/consoleCapture.js';

// Phase 1: Export optimization modules
export { MemoryManager } from './utils/optimization/memoryManager.js';
export { PerformanceOptimizer } from './utils/optimization/performanceOptimizer.js';

// Phase 2: Export database optimization module
export { DatabaseOptimizer } from './utils/optimization/databaseOptimizer.js';

// Phase 3: Export real-time optimization module
export { RealTimeOptimizer } from './utils/optimization/realTimeOptimizer.js';

// Phase 4: Export advanced analytics module
export { AdvancedAnalytics } from './utils/optimization/advancedAnalytics.js';

// Phase 5: Export security optimization module
export { SecurityOptimizer } from './utils/optimization/securityOptimizer.js';

// Default export for easy integration
export default MonitoringService; 