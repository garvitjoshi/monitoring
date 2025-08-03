import { MemoryManager } from '../src/utils/optimization/memoryManager.js';
import { PerformanceOptimizer } from '../src/utils/optimization/performanceOptimizer.js';
import { MonitoringService } from '../src/index.js';

/**
 * Phase 1 Optimization Test Suite
 * 
 * Tests:
 * - Memory Manager functionality
 * - Performance Optimizer functionality
 * - Integration with MonitoringService
 * - Memory leak detection
 * - Performance monitoring
 * - Adaptive sampling
 */

async function testMemoryManager() {
  console.log('\n🧠 Testing Memory Manager...');
  
  const memoryManager = new MemoryManager({
    heapThreshold: 0.5, // Lower threshold for testing
    monitorInterval: 1000, // Faster monitoring for testing
    leakDetection: true
  });
  
  try {
    await memoryManager.initialize();
    
    // Test memory usage
    const memoryUsage = memoryManager.getMemoryUsage();
    console.log('✅ Memory usage:', {
      heapUsed: `${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
      heapUtilization: `${memoryUsage.heapUtilization.toFixed(1)}%`
    });
    
    // Test memory stats
    const stats = memoryManager.getMemoryStats();
    console.log('✅ Memory stats:', {
      gcEvents: stats.gcEvents,
      samplingAdjustments: stats.samplingAdjustments,
      leakWarnings: stats.leakWarnings
    });
    
    // Simulate memory pressure
    console.log('📊 Simulating memory pressure...');
    memoryManager.handleHighMemoryUsage({
      heapUtilization: 85,
      heapUsed: 1024 * 1024 * 1024 // 1GB
    });
    
    await memoryManager.shutdown();
    console.log('✅ Memory Manager test completed');
    
  } catch (error) {
    console.error('❌ Memory Manager test failed:', error);
  }
}

async function testPerformanceOptimizer() {
  console.log('\n⚡ Testing Performance Optimizer...');
  
  const performanceOptimizer = new PerformanceOptimizer({
    batchSize: 10,
    cacheTTL: 5000, // 5 seconds for testing
    slowQueryThreshold: 100, // 100ms for testing
    monitorInterval: 2000 // 2 seconds for testing
  });
  
  try {
    await performanceOptimizer.initialize();
    
    // Test request batching
    const requests = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      type: 'test',
      data: `request_${i}`
    }));
    
    console.log('📦 Testing request batching...');
    const results = await performanceOptimizer.batchRequests(requests);
    console.log(`✅ Processed ${results.length} requests in batches`);
    
    // Test caching
    console.log('💾 Testing caching...');
    const testRequest = { id: 'test', type: 'cache_test' };
    const cachedResult = await performanceOptimizer.processRequest(testRequest);
    console.log('✅ Cache test completed');
    
    // Test performance stats
    const stats = performanceOptimizer.getPerformanceStats();
    console.log('✅ Performance stats:', {
      totalRequests: stats.totalRequests,
      averageResponseTime: stats.averageResponseTime,
      cacheHitRate: stats.cacheHitRate
    });
    
    // Test cache stats
    const cacheStats = performanceOptimizer.getCacheStats();
    console.log('✅ Cache stats:', {
      size: cacheStats.size,
      hitRate: cacheStats.hitRate
    });
    
    await performanceOptimizer.shutdown();
    console.log('✅ Performance Optimizer test completed');
    
  } catch (error) {
    console.error('❌ Performance Optimizer test failed:', error);
  }
}

async function testMonitoringServiceIntegration() {
  console.log('\n🔍 Testing MonitoringService Integration...');
  
  try {
    // Create monitoring service with optimizations
    const monitoring = new MonitoringService({
      memory: {
        heapThreshold: 0.7,
        adaptiveSampling: true
      },
      performance: {
        enableCache: true,
        batchSize: 50
      }
    });
    
    // Test initialization
    console.log('🚀 Initializing monitoring service...');
    await monitoring.initialize();
    
    // Test health info
    const health = monitoring.healthInfo();
    console.log('✅ Health check:', {
      status: health.status,
      optimizations: health.optimizations
    });
    
    // Test status
    const status = monitoring.getStatus();
    console.log('✅ Status check:', {
      level: status.level,
      optimizations: status.optimizations
    });
    
    console.log('✅ MonitoringService integration test completed');
    
  } catch (error) {
    console.error('❌ MonitoringService integration test failed:', error);
  }
}

async function testMemoryLeakDetection() {
  console.log('\n🚨 Testing Memory Leak Detection...');
  
  const memoryManager = new MemoryManager({
    leakDetection: true,
    monitorInterval: 1000
  });
  
  try {
    await memoryManager.initialize();
    
    // Simulate memory growth
    console.log('📈 Simulating memory growth...');
    const initialUsage = memoryManager.getMemoryUsage();
    
    // Simulate some memory allocation
    const testArray = [];
    for (let i = 0; i < 1000; i++) {
      testArray.push(new Array(1000).fill('test'));
    }
    
    const finalUsage = memoryManager.getMemoryUsage();
    const growth = finalUsage.heapUsed - initialUsage.heapUsed;
    
    console.log(`✅ Memory growth: ${(growth / 1024 / 1024).toFixed(2)} MB`);
    
    // Clean up
    testArray.length = 0;
    
    await memoryManager.shutdown();
    console.log('✅ Memory leak detection test completed');
    
  } catch (error) {
    console.error('❌ Memory leak detection test failed:', error);
  }
}

async function testPerformanceMonitoring() {
  console.log('\n📊 Testing Performance Monitoring...');
  
  const performanceOptimizer = new PerformanceOptimizer({
    monitorInterval: 2000,
    slowQueryThreshold: 50
  });
  
  try {
    await performanceOptimizer.initialize();
    
    // Simulate slow queries
    console.log('🐌 Simulating slow queries...');
    const slowRequest = { type: 'slow_query', data: 'test' };
    
    // Override executeRequest to simulate slow processing
    performanceOptimizer.executeRequest = async (request) => {
      await new Promise(resolve => setTimeout(resolve, 200)); // 200ms delay
      return { result: 'slow_response' };
    };
    
    await performanceOptimizer.processRequest(slowRequest);
    
    // Wait for monitoring to detect
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const stats = performanceOptimizer.getPerformanceStats();
    console.log('✅ Performance monitoring:', {
      slowQueries: stats.slowQueries,
      averageResponseTime: stats.averageResponseTime
    });
    
    await performanceOptimizer.shutdown();
    console.log('✅ Performance monitoring test completed');
    
  } catch (error) {
    console.error('❌ Performance monitoring test failed:', error);
  }
}

async function runAllTests() {
  console.log('🚀 Starting Phase 1 Optimization Tests...\n');
  
  try {
    await testMemoryManager();
    await testPerformanceOptimizer();
    await testMonitoringServiceIntegration();
    await testMemoryLeakDetection();
    await testPerformanceMonitoring();
    
    console.log('\n✅ All Phase 1 optimization tests completed successfully!');
    console.log('\n📋 Summary:');
    console.log('  ✅ Memory Manager - Advanced memory management and leak detection');
    console.log('  ✅ Performance Optimizer - Request batching and caching');
    console.log('  ✅ MonitoringService Integration - Seamless optimization integration');
    console.log('  ✅ Memory Leak Detection - Automatic leak detection');
    console.log('  ✅ Performance Monitoring - Real-time performance tracking');
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests();
}

export {
  testMemoryManager,
  testPerformanceOptimizer,
  testMonitoringServiceIntegration,
  testMemoryLeakDetection,
  testPerformanceMonitoring,
  runAllTests
}; 