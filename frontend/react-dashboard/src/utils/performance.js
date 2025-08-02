// Performance optimization utilities for the monitoring dashboard

// Debounce function to limit API calls
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function for scroll events
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Virtual scrolling helper
export const calculateVisibleRange = (scrollTop, containerHeight, itemHeight, totalItems, bufferSize = 5) => {
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize);
  const end = Math.min(totalItems, Math.ceil((scrollTop + containerHeight) / itemHeight) + bufferSize);
  return { start, end };
};

// Memory usage optimization
export const optimizeMemoryUsage = () => {
  // Clear console logs in production
  if (process.env.NODE_ENV === 'production') {
    console.log = () => {};
    console.debug = () => {};
  }
  
  // Optimize image loading
  const images = document.querySelectorAll('img');
  images.forEach(img => {
    img.loading = 'lazy';
  });
};

// Performance monitoring
export class PerformanceMonitor {
  constructor() {
    this.metrics = {
      renderTime: [],
      memoryUsage: [],
      frameRate: []
    };
    this.isMonitoring = false;
  }

  start() {
    this.isMonitoring = true;
    this.monitorFrameRate();
    this.monitorMemory();
  }

  stop() {
    this.isMonitoring = false;
  }

  monitorFrameRate() {
    if (!this.isMonitoring) return;

    let frameCount = 0;
    let lastTime = performance.now();

    const countFrames = () => {
      frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        this.metrics.frameRate.push(fps);
        
        // Keep only last 100 measurements
        if (this.metrics.frameRate.length > 100) {
          this.metrics.frameRate.shift();
        }
        
        frameCount = 0;
        lastTime = currentTime;
      }
      
      if (this.isMonitoring) {
        requestAnimationFrame(countFrames);
      }
    };

    requestAnimationFrame(countFrames);
  }

  monitorMemory() {
    if (!this.isMonitoring) return;

    if ('memory' in performance) {
      const memoryInfo = performance.memory;
      this.metrics.memoryUsage.push({
        used: memoryInfo.usedJSHeapSize,
        total: memoryInfo.totalJSHeapSize,
        limit: memoryInfo.jsHeapSizeLimit,
        timestamp: Date.now()
      });

      // Keep only last 50 measurements
      if (this.metrics.memoryUsage.length > 50) {
        this.metrics.memoryUsage.shift();
      }
    }

    setTimeout(() => this.monitorMemory(), 5000);
  }

  getAverageFrameRate() {
    if (this.metrics.frameRate.length === 0) return 0;
    return this.metrics.frameRate.reduce((a, b) => a + b, 0) / this.metrics.frameRate.length;
  }

  getMemoryUsage() {
    if (this.metrics.memoryUsage.length === 0) return null;
    const latest = this.metrics.memoryUsage[this.metrics.memoryUsage.length - 1];
    return {
      used: latest.used,
      total: latest.total,
      limit: latest.limit,
      percentage: (latest.used / latest.total) * 100
    };
  }

  getMetrics() {
    return {
      averageFrameRate: this.getAverageFrameRate(),
      memoryUsage: this.getMemoryUsage(),
      totalMeasurements: {
        frameRate: this.metrics.frameRate.length,
        memoryUsage: this.metrics.memoryUsage.length
      }
    };
  }
}

// Data chunking for large datasets
export const chunkData = (data, chunkSize = 1000) => {
  const chunks = [];
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(data.slice(i, i + chunkSize));
  }
  return chunks;
};

// Efficient data filtering
export const createEfficientFilter = (data, filterFn) => {
  const filtered = new Set();
  
  for (let i = 0; i < data.length; i++) {
    if (filterFn(data[i])) {
      filtered.add(data[i]);
    }
  }
  
  return Array.from(filtered);
};

// Optimized search function
export const optimizedSearch = (data, searchTerm, searchFields = []) => {
  if (!searchTerm) return data;
  
  const term = searchTerm.toLowerCase();
  return data.filter(item => {
    return searchFields.some(field => {
      const value = item[field];
      return value && value.toString().toLowerCase().includes(term);
    });
  });
};

// Cache management
export class DataCache {
  constructor(maxSize = 100) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  set(key, value) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }

  get(key) {
    const item = this.cache.get(key);
    if (item) {
      item.timestamp = Date.now(); // Update access time
      return item.value;
    }
    return null;
  }

  clear() {
    this.cache.clear();
  }

  size() {
    return this.cache.size;
  }
}

// Intersection Observer for lazy loading
export const createIntersectionObserver = (callback, options = {}) => {
  return new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        callback(entry.target);
      }
    });
  }, {
    root: null,
    rootMargin: '50px',
    threshold: 0.1,
    ...options
  });
};

// Web Worker for heavy computations
export const createWorker = (workerFunction) => {
  const blob = new Blob([`
    self.onmessage = function(e) {
      const result = (${workerFunction.toString()})(e.data);
      self.postMessage(result);
    };
  `], { type: 'application/javascript' });
  
  return new Worker(URL.createObjectURL(blob));
};

// Batch processing for large datasets
export const batchProcess = async (data, processFn, batchSize = 100) => {
  const results = [];
  
  for (let i = 0; i < data.length; i += batchSize) {
    const batch = data.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(processFn));
    results.push(...batchResults);
    
    // Yield control to prevent blocking
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  
  return results;
};

// Performance warning system
export class PerformanceWarning {
  constructor(thresholds = {}) {
    this.thresholds = {
      frameRate: 30,
      memoryUsage: 80, // percentage
      renderTime: 16, // ms
      ...thresholds
    };
    this.warnings = [];
  }

  checkPerformance(metrics) {
    const warnings = [];
    
    if (metrics.frameRate < this.thresholds.frameRate) {
      warnings.push(`Low frame rate: ${metrics.frameRate} FPS`);
    }
    
    if (metrics.memoryUsage && metrics.memoryUsage.percentage > this.thresholds.memoryUsage) {
      warnings.push(`High memory usage: ${metrics.memoryUsage.percentage.toFixed(1)}%`);
    }
    
    if (metrics.renderTime > this.thresholds.renderTime) {
      warnings.push(`Slow render time: ${metrics.renderTime}ms`);
    }
    
    this.warnings = warnings;
    return warnings;
  }

  getWarnings() {
    return this.warnings;
  }

  clearWarnings() {
    this.warnings = [];
  }
}

// Create a named export object
const performanceUtils = {
  debounce,
  throttle,
  calculateVisibleRange,
  optimizeMemoryUsage,
  PerformanceMonitor,
  chunkData,
  createEfficientFilter,
  optimizedSearch,
  DataCache,
  createIntersectionObserver,
  createWorker,
  batchProcess,
  PerformanceWarning
};

export default performanceUtils; 