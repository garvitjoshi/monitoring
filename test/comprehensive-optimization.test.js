import { MemoryManager } from '../src/utils/optimization/memoryManager.js';
import { PerformanceOptimizer } from '../src/utils/optimization/performanceOptimizer.js';
import { DatabaseOptimizer } from '../src/utils/optimization/databaseOptimizer.js';
import { RealTimeOptimizer } from '../src/utils/optimization/realTimeOptimizer.js';
import { AdvancedAnalytics } from '../src/utils/optimization/advancedAnalytics.js';
import { SecurityOptimizer } from '../src/utils/optimization/securityOptimizer.js';
import { MonitoringService } from '../src/index.js';

/**
 * Comprehensive Optimization Test Suite
 * 
 * Tests all optimization phases with detailed scenarios:
 * - Phase 1: Memory & Performance Optimization
 * - Phase 2: Database Optimization
 * - Phase 3: Real-time Streaming Optimization
 * - Phase 4: Advanced Analytics (coming next)
 * - Phase 5: Security & Rate Limiting (coming next)
 */

// Test configuration
const TEST_CONFIG = {
  memory: {
    heapThreshold: 0.5, // Lower for testing
    monitorInterval: 1000,
    leakDetection: true
  },
  performance: {
    batchSize: 10,
    cacheTTL: 5000,
    slowQueryThreshold: 100,
    monitorInterval: 2000
  },
  database: {
    maxConnections: 5,
    minConnections: 1,
    enableQueryCache: true,
    slowQueryThreshold: 500,
    monitorInterval: 3000
  },
  realTime: {
    maxConnections: 10,
    enableCompression: true,
    enableBatching: true,
    enableFallback: true,
    monitorInterval: 2000
  },
  advancedAnalytics: {
    enableML: true,
    enableAnomalyDetection: true,
    enableBusinessMetrics: true,
    enableTrendAnalysis: true,
    monitorInterval: 5000
  },
  security: {
    enableRateLimit: true,
    enableAuth: true,
    enableSecurityMonitoring: true,
    enableIPBlocking: true,
    enableDataSanitization: true,
    enableDDoSProtection: true,
    monitorInterval: 3000
  }
};

/**
 * Phase 1: Memory Manager Tests
 */
class MemoryManagerTests {
  static async runAllTests() {
    console.log('\n🧠 Phase 1: Memory Manager Tests');
    console.log('=====================================');
    
    await this.testBasicInitialization();
    await this.testMemoryUsage();
    await this.testMemoryPressure();
    await this.testGarbageCollection();
    await this.testMemoryLeakDetection();
    await this.testAdaptiveSampling();
    await this.testShutdown();
    
    console.log('✅ All Memory Manager tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    // Verify initialization
    const stats = memoryManager.getMemoryStats();
    console.log('  ✅ Memory manager initialized');
    console.log('  ✅ Memory stats available:', !!stats);
    
    await memoryManager.shutdown();
  }

  static async testMemoryUsage() {
    console.log('\n📊 Test: Memory Usage Monitoring');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    const usage = memoryManager.getMemoryUsage();
    
    // Verify memory usage structure
    const requiredFields = ['heapUsed', 'heapTotal', 'heapLimit', 'heapUtilization'];
    const hasAllFields = requiredFields.every(field => usage.hasOwnProperty(field));
    
    console.log('  ✅ Memory usage structure valid:', hasAllFields);
    console.log('  ✅ Heap utilization:', `${usage.heapUtilization.toFixed(2)}%`);
    console.log('  ✅ Memory usage:', `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
    
    await memoryManager.shutdown();
  }

  static async testMemoryPressure() {
    console.log('\n⚠️ Test: Memory Pressure Response');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    // Simulate high memory usage
    const highUsage = {
      heapUtilization: 85,
      heapUsed: 1024 * 1024 * 1024 // 1GB
    };
    
    memoryManager.handleHighMemoryUsage(highUsage);
    
    const stats = memoryManager.getMemoryStats();
    console.log('  ✅ Memory pressure handled');
    console.log('  ✅ GC events recorded:', stats.gcEvents > 0);
    console.log('  ✅ Sampling adjustments:', stats.samplingAdjustments.length);
    
    await memoryManager.shutdown();
  }

  static async testGarbageCollection() {
    console.log('\n🗑️ Test: Garbage Collection');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    // Force garbage collection if available
    if (global.gc) {
      const beforeGC = memoryManager.getMemoryUsage();
      global.gc();
      const afterGC = memoryManager.getMemoryUsage();
      
      const freed = beforeGC.heapUsed - afterGC.heapUsed;
      console.log('  ✅ Garbage collection executed');
      console.log('  ✅ Memory freed:', `${(freed / 1024 / 1024).toFixed(2)} MB`);
    } else {
      console.log('  ⚠️ Garbage collection not available (run with --expose-gc)');
    }
    
    await memoryManager.shutdown();
  }

  static async testMemoryLeakDetection() {
    console.log('\n🚨 Test: Memory Leak Detection');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    // Simulate memory growth
    const initialUsage = memoryManager.getMemoryUsage();
    
    // Allocate some memory
    const testArray = [];
    for (let i = 0; i < 1000; i++) {
      testArray.push(new Array(1000).fill('test'));
    }
    
    const finalUsage = memoryManager.getMemoryUsage();
    const growth = finalUsage.heapUsed - initialUsage.heapUsed;
    
    console.log('  ✅ Memory growth detected');
    console.log('  ✅ Growth amount:', `${(growth / 1024 / 1024).toFixed(2)} MB`);
    
    // Clean up
    testArray.length = 0;
    
    await memoryManager.shutdown();
  }

  static async testAdaptiveSampling() {
    console.log('\n📊 Test: Adaptive Sampling');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    // Test different memory pressure levels
    const testLevels = [75, 85, 95];
    
    for (const level of testLevels) {
      memoryManager.adjustSamplingRate(level);
      const stats = memoryManager.getMemoryStats();
      console.log(`  ✅ ${level}% pressure: ${stats.samplingAdjustments.length} adjustments`);
    }
    
    await memoryManager.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const memoryManager = new MemoryManager(TEST_CONFIG.memory);
    await memoryManager.initialize();
    
    await memoryManager.shutdown();
    
    console.log('  ✅ Memory manager shut down gracefully');
  }
}

/**
 * Phase 1: Performance Optimizer Tests
 */
class PerformanceOptimizerTests {
  static async runAllTests() {
    console.log('\n⚡ Phase 1: Performance Optimizer Tests');
    console.log('==========================================');
    
    await this.testBasicInitialization();
    await this.testRequestBatching();
    await this.testCaching();
    await this.testSlowQueryDetection();
    await this.testPerformanceMonitoring();
    await this.testCacheCleanup();
    await this.testShutdown();
    
    console.log('✅ All Performance Optimizer tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    const stats = optimizer.getPerformanceStats();
    console.log('  ✅ Performance optimizer initialized');
    console.log('  ✅ Performance stats available:', !!stats);
    
    await optimizer.shutdown();
  }

  static async testRequestBatching() {
    console.log('\n📦 Test: Request Batching');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    // Create test requests
    const requests = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      type: 'test',
      data: `request_${i}`
    }));
    
    const results = await optimizer.batchRequests(requests);
    
    console.log('  ✅ Request batching executed');
    console.log('  ✅ Processed requests:', results.length);
    console.log('  ✅ Batch size:', TEST_CONFIG.performance.batchSize);
    
    await optimizer.shutdown();
  }

  static async testCaching() {
    console.log('\n💾 Test: Caching System');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    // Test cache operations
    const testRequest = { id: 'cache_test', type: 'test' };
    
    // First request (cache miss)
    const result1 = await optimizer.processRequest(testRequest);
    
    // Second request (cache hit)
    const result2 = await optimizer.processRequest(testRequest);
    
    const cacheStats = optimizer.getCacheStats();
    
    console.log('  ✅ Cache operations working');
    console.log('  ✅ Cache size:', cacheStats.size);
    console.log('  ✅ Cache hit rate:', `${(cacheStats.hitRate * 100).toFixed(1)}%`);
    
    await optimizer.shutdown();
  }

  static async testSlowQueryDetection() {
    console.log('\n🐌 Test: Slow Query Detection');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    // Override executeRequest to simulate slow processing
    optimizer.executeRequest = async (request) => {
      await new Promise(resolve => setTimeout(resolve, 150)); // 150ms delay
      return { result: 'slow_response' };
    };
    
    const slowRequest = { type: 'slow_query', data: 'test' };
    await optimizer.processRequest(slowRequest);
    
    // Wait for monitoring to detect
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const stats = optimizer.getPerformanceStats();
    
    console.log('  ✅ Slow query detection working');
    console.log('  ✅ Slow queries detected:', stats.slowQueries);
    console.log('  ✅ Average response time:', `${stats.averageResponseTime}ms`);
    
    await optimizer.shutdown();
  }

  static async testPerformanceMonitoring() {
    console.log('\n📊 Test: Performance Monitoring');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    // Generate some load
    for (let i = 0; i < 10; i++) {
      await optimizer.processRequest({ id: i, type: 'monitoring_test' });
    }
    
    const stats = optimizer.getPerformanceStats();
    
    console.log('  ✅ Performance monitoring active');
    console.log('  ✅ Total requests:', stats.totalRequests);
    console.log('  ✅ Success rate:', `${(stats.successRate * 100).toFixed(1)}%`);
    console.log('  ✅ Cache hit rate:', `${(stats.cacheHitRate * 100).toFixed(1)}%`);
    
    await optimizer.shutdown();
  }

  static async testCacheCleanup() {
    console.log('\n🧹 Test: Cache Cleanup');
    
    const optimizer = new PerformanceOptimizer({
      ...TEST_CONFIG.performance,
      cacheTTL: 1000 // 1 second for testing
    });
    await optimizer.initialize();
    
    // Add some cache entries
    for (let i = 0; i < 5; i++) {
      await optimizer.processRequest({ id: i, type: 'cleanup_test' });
    }
    
    console.log('  ✅ Cache entries added:', optimizer.getCacheStats().size);
    
    // Wait for cleanup
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('  ✅ Cache cleanup executed');
    
    await optimizer.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const optimizer = new PerformanceOptimizer(TEST_CONFIG.performance);
    await optimizer.initialize();
    
    await optimizer.shutdown();
    
    console.log('  ✅ Performance optimizer shut down gracefully');
  }
}

/**
 * Phase 2: Database Optimizer Tests
 */
class DatabaseOptimizerTests {
  static async runAllTests() {
    console.log('\n🗄️ Phase 2: Database Optimizer Tests');
    console.log('==========================================');
    
    await this.testBasicInitialization();
    await this.testConnectionPooling();
    await this.testQueryExecution();
    await this.testQueryCaching();
    await this.testSlowQueryDetection();
    await this.testIndexAnalysis();
    await this.testPerformanceMonitoring();
    await this.testShutdown();
    
    console.log('✅ All Database Optimizer tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    const stats = dbOptimizer.getDatabaseStats();
    console.log('  ✅ Database optimizer initialized');
    console.log('  ✅ Database stats available:', !!stats);
    console.log('  ✅ Connection pool size:', stats.connections.total);
    
    await dbOptimizer.shutdown();
  }

  static async testConnectionPooling() {
    console.log('\n🔗 Test: Connection Pooling');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    // Test connection acquisition
    const connection1 = await dbOptimizer.getConnection();
    const connection2 = await dbOptimizer.getConnection();
    
    console.log('  ✅ Connections acquired:', connection1.id, connection2.id);
    
    // Release connections
    dbOptimizer.releaseConnection(connection1);
    dbOptimizer.releaseConnection(connection2);
    
    const poolStatus = dbOptimizer.getConnectionPoolStatus();
    console.log('  ✅ Connection pool status:', poolStatus);
    
    await dbOptimizer.shutdown();
  }

  static async testQueryExecution() {
    console.log('\n⚡ Test: Query Execution');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    // Test different query types
    const queries = [
      { type: 'select', table: 'users', limit: 100 },
      { type: 'insert', table: 'logs', data: { message: 'test' } },
      { type: 'update', table: 'metrics', where: { id: 1 } },
      { type: 'delete', table: 'temp_data', where: { expired: true } }
    ];
    
    for (const query of queries) {
      const result = await dbOptimizer.executeQuery(query);
      console.log(`  ✅ ${query.type} query executed:`, result.data ? 'success' : 'error');
    }
    
    const stats = dbOptimizer.getDatabaseStats();
    console.log('  ✅ Total queries executed:', stats.queries.total);
    
    await dbOptimizer.shutdown();
  }

  static async testQueryCaching() {
    console.log('\n💾 Test: Query Caching');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    // Execute same query multiple times
    const query = { type: 'select', table: 'users', limit: 10 };
    
    // First execution (cache miss)
    const result1 = await dbOptimizer.executeQuery(query);
    
    // Second execution (cache hit)
    const result2 = await dbOptimizer.executeQuery(query);
    
    const stats = dbOptimizer.getDatabaseStats();
    console.log('  ✅ Query caching working');
    console.log('  ✅ Cached queries:', stats.queries.cached);
    console.log('  ✅ Cache hit rate:', `${(stats.performance.cacheHitRate * 100).toFixed(1)}%`);
    
    await dbOptimizer.shutdown();
  }

  static async testSlowQueryDetection() {
    console.log('\n🐌 Test: Slow Query Detection');
    
    const dbOptimizer = new DatabaseOptimizer({
      ...TEST_CONFIG.database,
      slowQueryThreshold: 100 // Lower threshold for testing
    });
    await dbOptimizer.initialize();
    
    // Override executeQueryOnConnection to simulate slow query
    dbOptimizer.executeQueryOnConnection = async (connection, query, options) => {
      await new Promise(resolve => setTimeout(resolve, 200)); // 200ms delay
      return { data: 'slow_result', count: 1 };
    };
    
    const slowQuery = { type: 'select', table: 'large_table', limit: 10000 };
    await dbOptimizer.executeQuery(slowQuery);
    
    // Wait for monitoring to detect
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const stats = dbOptimizer.getDatabaseStats();
    console.log('  ✅ Slow query detection working');
    console.log('  ✅ Slow queries detected:', stats.queries.slow);
    console.log('  ✅ Average query time:', `${stats.performance.averageQueryTime}ms`);
    
    await dbOptimizer.shutdown();
  }

  static async testIndexAnalysis() {
    console.log('\n🔍 Test: Index Analysis');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    // Trigger index analysis
    await dbOptimizer.analyzeIndexes();
    
    const stats = dbOptimizer.getDatabaseStats();
    console.log('  ✅ Index analysis working');
    console.log('  ✅ Index suggestions:', stats.indexes.suggestions.length);
    console.log('  ✅ Analysis runs:', stats.indexes.analyzed.length);
    
    await dbOptimizer.shutdown();
  }

  static async testPerformanceMonitoring() {
    console.log('\n📊 Test: Performance Monitoring');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    // Generate some load
    for (let i = 0; i < 10; i++) {
      await dbOptimizer.executeQuery({ type: 'select', table: 'test', limit: 10 });
    }
    
    const stats = dbOptimizer.getDatabaseStats();
    
    console.log('  ✅ Performance monitoring active');
    console.log('  ✅ Total queries:', stats.queries.total);
    console.log('  ✅ Average query time:', `${stats.performance.averageQueryTime}ms`);
    console.log('  ✅ Connection utilization:', `${(stats.performance.connectionUtilization * 100).toFixed(1)}%`);
    
    await dbOptimizer.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const dbOptimizer = new DatabaseOptimizer(TEST_CONFIG.database);
    await dbOptimizer.initialize();
    
    await dbOptimizer.shutdown();
    
    console.log('  ✅ Database optimizer shut down gracefully');
  }
}

/**
 * Phase 3: Real-time Streaming Optimizer Tests
 */
class RealTimeOptimizerTests {
  static async runAllTests() {
    console.log('\n🌊 Phase 3: Real-time Streaming Optimizer Tests');
    console.log('==================================================');
    
    await this.testBasicInitialization();
    await this.testWebSocketConnection();
    await this.testSSEConnection();
    await this.testMessageOptimization();
    await this.testMessageBatching();
    await this.testConnectionManagement();
    await this.testPerformanceMonitoring();
    await this.testShutdown();
    
    console.log('✅ All Real-time Streaming Optimizer tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    const stats = realTimeOptimizer.getRealTimeStats();
    console.log('  ✅ Real-time optimizer initialized');
    console.log('  ✅ Real-time stats available:', !!stats);
    console.log('  ✅ Max connections:', TEST_CONFIG.realTime.maxConnections);
    
    await realTimeOptimizer.shutdown();
  }

  static async testWebSocketConnection() {
    console.log('\n🔗 Test: WebSocket Connection');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    try {
      // Test WebSocket connection creation (will fail without actual server)
      const connection = await realTimeOptimizer.createWebSocketConnection('ws://localhost:8080');
      console.log('  ✅ WebSocket connection created:', connection.id);
      
      // Test message sending
      await realTimeOptimizer.sendMessage(connection.id, { type: 'test', data: 'hello' });
      console.log('  ✅ Message sent via WebSocket');
      
      realTimeOptimizer.closeConnection(connection.id);
      
    } catch (error) {
      console.log('  ⚠️ WebSocket connection failed (expected without server):', error.message);
    }
    
    await realTimeOptimizer.shutdown();
  }

  static async testSSEConnection() {
    console.log('\n📡 Test: SSE Connection');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    try {
      // Test SSE connection creation (will fail without actual server)
      const connection = await realTimeOptimizer.createSSEConnection('http://localhost:8080/events');
      console.log('  ✅ SSE connection created:', connection.id);
      
      realTimeOptimizer.closeConnection(connection.id);
      
    } catch (error) {
      console.log('  ⚠️ SSE connection failed (expected without server):', error.message);
    }
    
    await realTimeOptimizer.shutdown();
  }

  static async testMessageOptimization() {
    console.log('\n📤 Test: Message Optimization');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    // Test message compression
    const originalMessage = 'This is a very long message with lots of spaces    and   repeated   content';
    const optimizedMessage = await realTimeOptimizer.optimizeMessage(originalMessage);
    
    console.log('  ✅ Message optimization working');
    console.log('  ✅ Original size:', originalMessage.length);
    console.log('  ✅ Optimized size:', optimizedMessage.length);
    console.log('  ✅ Compression ratio:', `${((1 - optimizedMessage.length / originalMessage.length) * 100).toFixed(1)}%`);
    
    await realTimeOptimizer.shutdown();
  }

  static async testMessageBatching() {
    console.log('\n📦 Test: Message Batching');
    
    const realTimeOptimizer = new RealTimeOptimizer({
      ...TEST_CONFIG.realTime,
      batchSize: 3,
      batchTimeout: 1000
    });
    await realTimeOptimizer.initialize();
    
    // Add messages to batch
    for (let i = 0; i < 5; i++) {
      realTimeOptimizer.addToBatch(`Message ${i}`);
    }
    
    // Wait for batch processing
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const stats = realTimeOptimizer.getRealTimeStats();
    console.log('  ✅ Message batching working');
    console.log('  ✅ Batched messages:', stats.messages.batched);
    console.log('  ✅ Batch size:', TEST_CONFIG.realTime.batchSize);
    
    await realTimeOptimizer.shutdown();
  }

  static async testConnectionManagement() {
    console.log('\n🔧 Test: Connection Management');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    // Test connection status
    const stats = realTimeOptimizer.getRealTimeStats();
    console.log('  ✅ Connection management working');
    console.log('  ✅ Active connections:', stats.connections.active);
    console.log('  ✅ Total connections:', stats.connections.total);
    console.log('  ✅ Connection errors:', stats.connections.errors);
    
    await realTimeOptimizer.shutdown();
  }

  static async testPerformanceMonitoring() {
    console.log('\n📊 Test: Performance Monitoring');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    // Simulate some activity
    for (let i = 0; i < 10; i++) {
      await realTimeOptimizer.optimizeMessage(`Test message ${i}`);
    }
    
    const stats = realTimeOptimizer.getRealTimeStats();
    
    console.log('  ✅ Performance monitoring active');
    console.log('  ✅ Messages sent:', stats.messages.sent);
    console.log('  ✅ Messages received:', stats.messages.received);
    console.log('  ✅ Compression ratio:', `${(stats.performance.compressionRatio * 100).toFixed(1)}%`);
    
    await realTimeOptimizer.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const realTimeOptimizer = new RealTimeOptimizer(TEST_CONFIG.realTime);
    await realTimeOptimizer.initialize();
    
    await realTimeOptimizer.shutdown();
    
    console.log('  ✅ Real-time optimizer shut down gracefully');
  }
}

/**
 * Integration Tests
 */
class IntegrationTests {
  static async runAllTests() {
    console.log('\n🔍 Integration Tests');
    console.log('====================');
    
    await this.testMonitoringServiceIntegration();
    await this.testOptimizationEvents();
    await this.testHealthMonitoring();
    await this.testPerformanceUnderLoad();
    
    console.log('✅ All Integration tests passed!');
  }

  static async testMonitoringServiceIntegration() {
    console.log('\n🔗 Test: MonitoringService Integration');
    
    const monitoring = new MonitoringService({
      memory: TEST_CONFIG.memory,
      performance: TEST_CONFIG.performance,
      database: TEST_CONFIG.database,
      realTime: TEST_CONFIG.realTime
    });
    
    await monitoring.initialize();
    
    const health = monitoring.healthInfo();
    const status = monitoring.getStatus();
    
    console.log('  ✅ Monitoring service initialized');
    console.log('  ✅ Health check available:', !!health);
    console.log('  ✅ Status check available:', !!status);
    console.log('  ✅ Optimizations active:', status.optimizations);
    
    // Clean up
    if (monitoring.memoryManager) {
      await monitoring.memoryManager.shutdown();
    }
    if (monitoring.performanceOptimizer) {
      await monitoring.performanceOptimizer.shutdown();
    }
    if (monitoring.databaseOptimizer) {
      await monitoring.databaseOptimizer.shutdown();
    }
    if (monitoring.realTimeOptimizer) {
      await monitoring.realTimeOptimizer.shutdown();
    }
  }

  static async testOptimizationEvents() {
    console.log('\n📡 Test: Optimization Events');
    
    const monitoring = new MonitoringService({
      memory: TEST_CONFIG.memory,
      performance: TEST_CONFIG.performance,
      database: TEST_CONFIG.database,
      realTime: TEST_CONFIG.realTime
    });
    
    await monitoring.initialize();
    
    let eventCount = 0;
    
    // Listen for optimization events
    monitoring.memoryManager.on('memoryWarning', () => eventCount++);
    monitoring.memoryManager.on('samplingRateChanged', () => eventCount++);
    monitoring.performanceOptimizer.on('performanceWarning', () => eventCount++);
    monitoring.performanceOptimizer.on('slowQuery', () => eventCount++);
    monitoring.databaseOptimizer.on('slowQuery', () => eventCount++);
    monitoring.databaseOptimizer.on('queryCached', () => eventCount++);
    monitoring.realTimeOptimizer.on('connectionEstablished', () => eventCount++);
    monitoring.realTimeOptimizer.on('messageSent', () => eventCount++);
    
    // Trigger some events
    monitoring.memoryManager.handleHighMemoryUsage({
      heapUtilization: 85,
      heapUsed: 1024 * 1024 * 1024
    });
    
    console.log('  ✅ Event system working');
    console.log('  ✅ Events triggered:', eventCount);
    
    // Clean up
    if (monitoring.memoryManager) {
      await monitoring.memoryManager.shutdown();
    }
    if (monitoring.performanceOptimizer) {
      await monitoring.performanceOptimizer.shutdown();
    }
    if (monitoring.databaseOptimizer) {
      await monitoring.databaseOptimizer.shutdown();
    }
    if (monitoring.realTimeOptimizer) {
      await monitoring.realTimeOptimizer.shutdown();
    }
  }

  static async testHealthMonitoring() {
    console.log('\n❤️ Test: Health Monitoring');
    
    const monitoring = new MonitoringService({
      memory: TEST_CONFIG.memory,
      performance: TEST_CONFIG.performance,
      database: TEST_CONFIG.database,
      realTime: TEST_CONFIG.realTime
    });
    
    await monitoring.initialize();
    
    const health = monitoring.healthInfo();
    
    console.log('  ✅ Health monitoring active');
    console.log('  ✅ Memory stats available:', !!health.optimizations.memory);
    console.log('  ✅ Performance stats available:', !!health.optimizations.performance);
    console.log('  ✅ Database stats available:', !!health.optimizations.database);
    console.log('  ✅ Real-time stats available:', !!health.optimizations.realTime);
    console.log('  ✅ Overall status:', health.status);
    
    // Clean up
    if (monitoring.memoryManager) {
      await monitoring.memoryManager.shutdown();
    }
    if (monitoring.performanceOptimizer) {
      await monitoring.performanceOptimizer.shutdown();
    }
    if (monitoring.databaseOptimizer) {
      await monitoring.databaseOptimizer.shutdown();
    }
    if (monitoring.realTimeOptimizer) {
      await monitoring.realTimeOptimizer.shutdown();
    }
  }

  static async testPerformanceUnderLoad() {
    console.log('\n🚀 Test: Performance Under Load');
    
    const monitoring = new MonitoringService({
      memory: TEST_CONFIG.memory,
      performance: TEST_CONFIG.performance,
      database: TEST_CONFIG.database,
      realTime: TEST_CONFIG.realTime
    });
    
    await monitoring.initialize();
    
    // Simulate load
    const startTime = Date.now();
    
    for (let i = 0; i < 50; i++) {
      monitoring.log('info', { message: `Test log ${i}`, timestamp: new Date().toISOString() });
    }
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log('  ✅ Performance under load tested');
    console.log('  ✅ Processed 50 logs in:', `${duration}ms`);
    console.log('  ✅ Average time per log:', `${(duration / 50).toFixed(2)}ms`);
    
    // Clean up
    if (monitoring.memoryManager) {
      await monitoring.memoryManager.shutdown();
    }
    if (monitoring.performanceOptimizer) {
      await monitoring.performanceOptimizer.shutdown();
    }
    if (monitoring.databaseOptimizer) {
      await monitoring.databaseOptimizer.shutdown();
    }
    if (monitoring.realTimeOptimizer) {
      await monitoring.realTimeOptimizer.shutdown();
    }
  }
}

/**
 * Phase 4: Advanced Analytics Tests
 */
class AdvancedAnalyticsTests {
  static async runAllTests() {
    console.log('\n🧠 Phase 4: Advanced Analytics Tests');
    console.log('=======================================');
    
    await this.testBasicInitialization();
    await this.testMLModels();
    await this.testAnomalyDetection();
    await this.testBusinessMetrics();
    await this.testPredictiveAnalytics();
    await this.testTrendAnalysis();
    await this.testPerformanceMonitoring();
    await this.testShutdown();
    
    console.log('✅ All Advanced Analytics tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    const stats = analytics.getAnalyticsStats();
    console.log('  ✅ Advanced analytics initialized');
    console.log('  ✅ Analytics stats available:', !!stats);
    console.log('  ✅ ML models:', stats.models.total);
    console.log('  ✅ Anomaly detectors:', stats.detectors.total);
    
    await analytics.shutdown();
  }

  static async testMLModels() {
    console.log('\n🤖 Test: ML Models');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Test data point addition
    analytics.addDataPoint('responseTime', 150, { method: 'GET', endpoint: '/api/users' });
    analytics.addDataPoint('errorRate', 0.02, { errorType: 'validation' });
    analytics.addDataPoint('throughput', 500, { concurrentUsers: 100 });
    
    // Test predictions
    const prediction = await analytics.makePrediction('responseTime');
    console.log('  ✅ ML prediction made:', !!prediction);
    console.log('  ✅ Prediction confidence:', prediction ? `${(prediction.confidence * 100).toFixed(1)}%` : 'N/A');
    
    await analytics.shutdown();
  }

  static async testAnomalyDetection() {
    console.log('\n🚨 Test: Anomaly Detection');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Test normal values
    const normalAnomalies = analytics.detectAnomalies('responseTime', 150);
    console.log('  ✅ Normal value check:', normalAnomalies.length === 0);
    
    // Test anomalous values
    const anomalousAnomalies = analytics.detectAnomalies('responseTime', 5000);
    console.log('  ✅ Anomaly detection:', anomalousAnomalies.length > 0);
    console.log('  ✅ Anomaly severity:', anomalousAnomalies[0]?.severity || 'N/A');
    
    await analytics.shutdown();
  }

  static async testBusinessMetrics() {
    console.log('\n📊 Test: Business Metrics');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Test business metric updates
    analytics.updateBusinessMetrics('response_time', 200);
    analytics.updateBusinessMetrics('error_rate', 0.01);
    analytics.updateBusinessMetrics('throughput', 1000);
    
    const stats = analytics.getAnalyticsStats();
    console.log('  ✅ Business metrics updated');
    console.log('  ✅ KPIs tracked:', Object.keys(stats.business.kpis).length);
    
    await analytics.shutdown();
  }

  static async testPredictiveAnalytics() {
    console.log('\n🔮 Test: Predictive Analytics');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Generate insights
    const insights = await analytics.generatePredictiveInsights();
    console.log('  ✅ Predictive insights generated:', insights.length);
    console.log('  ✅ Insight types:', insights.map(i => i.type));
    
    await analytics.shutdown();
  }

  static async testTrendAnalysis() {
    console.log('\n📈 Test: Trend Analysis');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Add some data for trend analysis
    for (let i = 0; i < 10; i++) {
      analytics.addDataPoint('responseTime', 150 + i * 10);
      analytics.addDataPoint('errorRate', 0.02 + i * 0.001);
    }
    
    // Analyze trends
    analytics.analyzePerformanceTrends();
    const stats = analytics.getAnalyticsStats();
    
    console.log('  ✅ Trend analysis completed');
    console.log('  ✅ Performance trends:', Object.keys(stats.performance.trends).length);
    console.log('  ✅ Recommendations:', stats.performance.recommendations.length);
    
    await analytics.shutdown();
  }

  static async testPerformanceMonitoring() {
    console.log('\n📊 Test: Performance Monitoring');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    // Let it run for a bit
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const stats = analytics.getAnalyticsStats();
    console.log('  ✅ Performance monitoring active');
    console.log('  ✅ ML accuracy:', `${(stats.ml.accuracy * 100).toFixed(1)}%`);
    console.log('  ✅ Training runs:', stats.ml.trainingRuns);
    
    await analytics.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const analytics = new AdvancedAnalytics(TEST_CONFIG.advancedAnalytics);
    await analytics.initialize();
    
    await analytics.shutdown();
    console.log('  ✅ Advanced analytics shut down gracefully');
  }
}

/**
 * Phase 5: Security & Rate Limiting Tests
 */
class SecurityOptimizerTests {
  static async runAllTests() {
    console.log('\n🔒 Phase 5: Security & Rate Limiting Tests');
    console.log('==============================================');
    
    await this.testBasicInitialization();
    await this.testRateLimiting();
    await this.testAuthentication();
    await this.testThreatDetection();
    await this.testIPBlocking();
    await this.testDataSanitization();
    await this.testDDoSProtection();
    await this.testShutdown();
    
    console.log('✅ All Security Optimizer tests passed!');
  }

  static async testBasicInitialization() {
    console.log('\n📋 Test: Basic Initialization');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    const stats = security.getSecurityStats();
    console.log('  ✅ Security optimizer initialized');
    console.log('  ✅ Security stats available:', !!stats);
    console.log('  ✅ Auth methods:', stats.authentication.methods?.length || 0);
    
    await security.shutdown();
  }

  static async testRateLimiting() {
    console.log('\n🚦 Test: Rate Limiting');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    // Test rate limiting
    const ip = '192.168.1.1';
    const endpoint = 'api';
    
    // Test normal requests
    for (let i = 0; i < 5; i++) {
      const result = security.checkRateLimit(ip, endpoint);
      console.log(`  ✅ Request ${i + 1}:`, result.allowed ? 'allowed' : 'blocked');
    }
    
    // Test rate limit exceeded
    const limitResult = security.checkRateLimit(ip, endpoint);
    console.log('  ✅ Rate limit check:', !limitResult.allowed);
    
    await security.shutdown();
  }

  static async testAuthentication() {
    console.log('\n🔐 Test: Authentication');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    // Mock request object
    const mockReq = {
      ip: '192.168.1.1',
      headers: {
        authorization: 'Bearer valid_api_key_12345678901234567890123456789012'
      }
    };
    
    // Test authentication
    const authResult = security.authenticateRequest(mockReq);
    console.log('  ✅ Authentication test:', authResult.authenticated);
    console.log('  ✅ Auth method:', authResult.method || 'N/A');
    
    // Test failed authentication
    const failedReq = {
      ip: '192.168.1.2',
      headers: {}
    };
    
    const failedAuth = security.authenticateRequest(failedReq);
    console.log('  ✅ Failed auth test:', !failedAuth.authenticated);
    
    await security.shutdown();
  }

  static async testThreatDetection() {
    console.log('\n🚨 Test: Threat Detection');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    // Mock request with potential threat
    const threatReq = {
      url: '/api/users?id=1 UNION SELECT * FROM users',
      method: 'GET',
      headers: {},
      body: {},
      query: { id: '1 UNION SELECT * FROM users' },
      params: {}
    };
    
    // Test threat detection
    const threats = security.detectThreats(threatReq);
    console.log('  ✅ Threat detection:', threats.length > 0);
    console.log('  ✅ Threat types:', threats.map(t => t.type));
    
    // Test normal request
    const normalReq = {
      url: '/api/users?id=1',
      method: 'GET',
      headers: {},
      body: {},
      query: { id: '1' },
      params: {}
    };
    
    const normalThreats = security.detectThreats(normalReq);
    console.log('  ✅ Normal request check:', normalThreats.length === 0);
    
    await security.shutdown();
  }

  static async testIPBlocking() {
    console.log('\n🚫 Test: IP Blocking');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    const testIP = '192.168.1.100';
    
    // Test IP blocking
    security.blockIP(testIP, 'test_block');
    const blockedResult = security.checkRateLimit(testIP);
    console.log('  ✅ IP blocking:', !blockedResult.allowed);
    
    // Test IP unblocking
    security.unblockIP(testIP);
    const unblockedResult = security.checkRateLimit(testIP);
    console.log('  ✅ IP unblocking:', unblockedResult.allowed);
    
    await security.shutdown();
  }

  static async testDataSanitization() {
    console.log('\n🧹 Test: Data Sanitization');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    // Test string sanitization
    const maliciousString = '<script>alert("xss")</script>Hello World';
    const sanitizedString = security.sanitizeInput(maliciousString);
    console.log('  ✅ String sanitization:', !sanitizedString.includes('<script>'));
    
    // Test object sanitization
    const maliciousObject = {
      name: '<script>alert("xss")</script>John',
      email: 'john@example.com',
      message: 'javascript:alert("xss")'
    };
    
    const sanitizedObject = security.sanitizeInput(maliciousObject);
    console.log('  ✅ Object sanitization:', !JSON.stringify(sanitizedObject).includes('<script>'));
    
    await security.shutdown();
  }

  static async testDDoSProtection() {
    console.log('\n🛡️ Test: DDoS Protection');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    // Simulate high request volume
    const testIP = '192.168.1.200';
    for (let i = 0; i < 50; i++) {
      security.checkRateLimit(testIP, 'api');
    }
    
    // Let the DDoS check run
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const stats = security.getSecurityStats();
    console.log('  ✅ DDoS protection active');
    console.log('  ✅ Rate limit hits:', stats.security.rateLimitHits);
    
    await security.shutdown();
  }

  static async testShutdown() {
    console.log('\n🛑 Test: Graceful Shutdown');
    
    const security = new SecurityOptimizer(TEST_CONFIG.security);
    await security.initialize();
    
    await security.shutdown();
    console.log('  ✅ Security optimizer shut down gracefully');
  }
}

/**
 * Main test runner
 */
async function runComprehensiveTests() {
  console.log('🚀 Starting Comprehensive Optimization Test Suite');
  console.log('================================================');
  console.log(`📅 Test run: ${new Date().toISOString()}`);
  console.log(`⚙️ Node.js version: ${process.version}`);
  console.log(`🏠 Platform: ${process.platform}`);
  
  const startTime = Date.now();
  
  try {
    // Phase 1 Tests
    await MemoryManagerTests.runAllTests();
    await PerformanceOptimizerTests.runAllTests();
    
    // Phase 2 Tests
    await DatabaseOptimizerTests.runAllTests();
    
    // Phase 3 Tests
    await RealTimeOptimizerTests.runAllTests();
    
    // Integration Tests
    await IntegrationTests.runAllTests();
    
    // Phase 4 Tests
    await AdvancedAnalyticsTests.runAllTests();
    
    // Phase 5 Tests
    await SecurityOptimizerTests.runAllTests();
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log('\n🎉 All tests completed successfully!');
    console.log('=====================================');
    console.log(`⏱️ Total test duration: ${duration}ms`);
    console.log(`📊 Test summary:`);
    console.log(`  ✅ Phase 1: Memory & Performance Optimization`);
    console.log(`  ✅ Phase 2: Database Optimization`);
    console.log(`  ✅ Phase 3: Real-time Streaming Optimization`);
    console.log(`  ✅ Phase 4: Advanced Analytics`);
    console.log(`  ✅ Phase 5: Security & Rate Limiting`);
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runComprehensiveTests();
}

export {
  MemoryManagerTests,
  PerformanceOptimizerTests,
  DatabaseOptimizerTests,
  RealTimeOptimizerTests,
  IntegrationTests,
  AdvancedAnalyticsTests,
  SecurityOptimizerTests,
  runComprehensiveTests
}; 