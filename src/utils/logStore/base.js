import EventEmitter from 'events';

/**
 * Base LogStore Class
 * 
 * This is the foundation class that provides:
 * - Core configuration management
 * - Event handling (newLog, logsCleared, etc.)
 * - Basic initialization
 * - Common utility methods
 * 
 * All other log store modules will extend or compose with this base class.
 */
export class BaseLogStore extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      maxMemoryLogs: options.maxMemoryLogs || 1000,
      maxArchiveLogs: options.maxArchiveLogs || 5000,
      enableSampling: options.enableSampling || false,
      samplingRate: options.samplingRate || 1.0,
      enablePersistence: options.enablePersistence || false,
      instanceId: options.instanceId || 'default',
      projectName: options.projectName || 'monitoring',
      level: options.level || 'level2',
      // Route filtering configuration
      filterMonitoringRoutes: options.filterMonitoringRoutes !== false, // Default: true
      filterConsoleRoutes: options.filterConsoleRoutes !== false, // Default: true
      filterHealthRoutes: options.filterHealthRoutes !== false, // Default: true
      excludedRoutes: options.excludedRoutes || [
        '/monitoring',
        '/console',
        '/ping',
        '/favicon.ico',
        '/robots.txt'
      ],
      forceMongoDBOnly: options.forceMongoDBOnly || false, // New flag for MongoDB-only mode
      ...options
    };

    // Core storage (will be extended by other modules)
    this.memoryLogs = [];
    this.archivedLogs = [];
    this.metrics = this.initializeMetrics();
    
    // Initialize based on configuration
    this.initialize();
  }

  /**
   * Initialize the log store
   */
  async initialize() {
    try {
      // console.log('🔧 Initializing Base LogStore...');
      
      // If forceMongoDBOnly is true, disable file persistence
      if (this.config.forceMongoDBOnly) {
        // console.log('🗄️ Force MongoDB-only mode: Disabling file persistence');
        this.config.enablePersistence = false;
      }
      
      // Initialize metrics
      this.metrics = this.initializeMetrics();
      
      // Clean up any existing excluded logs
      this.cleanupExcludedLogs();
      
      // console.log('✅ Base LogStore initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Base LogStore:', error);
      throw error;
    }
  }

  /**
   * Add log entry to the store
   */
  addLog(logEntry) {
    // Filter out unwanted routes based on configuration
    const url = logEntry.url || logEntry.path || '';
    
    // Check if route should be excluded
    const shouldExclude = this.config.excludedRoutes.some(excludedRoute => 
      url.startsWith(excludedRoute) || url.includes(excludedRoute)
    );
    
    // Skip excluded routes
    if (shouldExclude) {
      // console.log(`🚫 [Route Filter] Skipping log: ${logEntry.method} ${url} (excluded route)`);
      return; // Don't log these routes
    }

    // Apply sampling for high-traffic scenarios
    if (this.config.enableSampling && Math.random() > this.config.samplingRate) {
      // Log sampling activity occasionally (1% of skipped logs to avoid spam)
      if (Math.random() < 0.01) {
        // console.log(`📊 [Sampling] Skipped log: ${logEntry.method} ${logEntry.url} (${(this.config.samplingRate * 100).toFixed(0)}% sampling active)`);
      }
      return; // Skip this log
    }

    // Add instance information for distributed setups
    const enhancedLogEntry = {
      ...logEntry,
      instanceId: this.config.instanceId,
      persistent: this.config.enablePersistence
    };

    // Add to memory (hot storage)
    this.memoryLogs.unshift(enhancedLogEntry);
    
    // Maintain memory limits with tiered storage
    if (this.memoryLogs.length > this.config.maxMemoryLogs) {
      const oldLog = this.memoryLogs.pop();
      
      // Move to archive instead of discarding
      this.archivedLogs.unshift(oldLog);
      if (this.archivedLogs.length > this.config.maxArchiveLogs) {
        this.archivedLogs.pop();
      }
    }
    
    // Update metrics
    this.updateMetrics(enhancedLogEntry);
    
    // Emit for real-time updates
    this.emit('newLog', enhancedLogEntry);
  }

  /**
   * Clean up existing console and monitoring logs
   */
  cleanupExcludedLogs() {
    const originalMemoryLength = this.memoryLogs.length;
    const originalArchiveLength = this.archivedLogs.length;
    
    // Clean memory logs
    this.memoryLogs = this.memoryLogs.filter(log => {
      const url = log.url || log.path || '';
      const isExcludedRoute = this.config.excludedRoutes.some(excludedRoute => 
        url.startsWith(excludedRoute) || url.includes(excludedRoute)
      );
      return !isExcludedRoute;
    });
    
    // Clean archived logs
    this.archivedLogs = this.archivedLogs.filter(log => {
      const url = log.url || log.path || '';
      const isExcludedRoute = this.config.excludedRoutes.some(excludedRoute => 
        url.startsWith(excludedRoute) || url.includes(excludedRoute)
      );
      return !isExcludedRoute;
    });
    
    const cleanedMemory = originalMemoryLength - this.memoryLogs.length;
    const cleanedArchive = originalArchiveLength - this.archivedLogs.length;
    
    if (cleanedMemory > 0 || cleanedArchive > 0) {
      // console.log(`🧹 [Cleanup] Removed ${cleanedMemory} memory logs and ${cleanedArchive} archived logs (excluded routes)`);
    }
  }

  /**
   * Get logs with filtering (base implementation)
   */
  getLogs(options = {}) {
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
      includeArchived = false,
      sortBy = 'timestamp',
      sortOrder = 'desc'
    } = options;

    // Combine memory and archived logs if requested
    let allLogs = [...this.memoryLogs];
    if (includeArchived) {
      allLogs = [...this.memoryLogs, ...this.archivedLogs];
    }

    // Apply filters
    let filteredLogs = [...allLogs];

    // Filter out console and monitoring routes from results
    filteredLogs = filteredLogs.filter(log => {
      const url = log.url || log.path || '';
      const isExcludedRoute = this.config.excludedRoutes.some(excludedRoute => 
        url.startsWith(excludedRoute) || url.includes(excludedRoute)
      );
      return !isExcludedRoute;
    });

    if (level) {
      filteredLogs = filteredLogs.filter(log => log.level === level);
    }

    if (method) {
      filteredLogs = filteredLogs.filter(log => log.method === method.toUpperCase());
    }

    if (status) {
      filteredLogs = filteredLogs.filter(log => log.statusCode?.toString().startsWith(status));
    }

    if (search) {
      const searchLower = search.toLowerCase();
      filteredLogs = filteredLogs.filter(log => 
        log.url?.toLowerCase().includes(searchLower) ||
        log.path?.toLowerCase().includes(searchLower) ||
        log.userAgent?.toLowerCase().includes(searchLower) ||
        log.ip?.includes(search) ||
        log.id?.includes(search) ||
        (typeof log.requestBody === 'string' && log.requestBody.toLowerCase().includes(searchLower)) ||
        (typeof log.responseBody === 'string' && log.responseBody.toLowerCase().includes(searchLower)) ||
        (typeof log.body === 'string' && log.body.toLowerCase().includes(searchLower)) ||
        (typeof log.data === 'string' && log.data.toLowerCase().includes(searchLower))
      );
    }

    if (route) {
      filteredLogs = filteredLogs.filter(log => 
        log.path === route || log.url === route || log.route === route
      );
    }

    if (startDate) {
      const start = new Date(startDate);
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= start);
    }

    if (endDate) {
      const end = new Date(endDate);
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= end);
    }

    if (instanceId) {
      filteredLogs = filteredLogs.filter(log => log.instanceId === instanceId);
    }

    // Apply sorting
    filteredLogs.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      
      if (sortOrder === 'desc') {
        return bValue > aValue ? 1 : -1;
      } else {
        return aValue > bValue ? 1 : -1;
      }
    });

    // Apply pagination
    const paginatedLogs = filteredLogs.slice(offset, offset + limit);

    return {
      logs: paginatedLogs,
      total: filteredLogs.length,
      offset,
      limit,
      hasMore: offset + limit < filteredLogs.length
    };
  }

  /**
   * Clear logs (base implementation)
   */
  async clearLogs(options = {}) {
    const { clearPersisted = false, clearArchived = true } = options;
    
    this.memoryLogs = [];
    
    if (clearArchived) {
      this.archivedLogs = [];
    }
    
    this.metrics = this.initializeMetrics();
    this.emit('logsCleared');
  }

  /**
   * Get sampling statistics
   */
  getSamplingStats() {
    if (!this.config.enableSampling) {
      return {
        enabled: false,
        rate: 0,
        skippedPercentage: 0
      };
    }

    return {
      enabled: true,
      rate: this.config.samplingRate,
      skippedPercentage: ((1 - this.config.samplingRate) * 100).toFixed(0)
    };
  }

  /**
   * Initialize metrics (base implementation)
   */
  initializeMetrics() {
    return {
      // Basic metrics
      totalRequests: 0,
      totalErrors: 0,
      totalWarnings: 0,
      totalSuccess: 0,
      
      // Performance metrics
      averageResponseTime: 0,
      minResponseTime: Infinity,
      maxResponseTime: 0,
      responseTimePercentiles: {
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0
      },
      
      // Request metrics
      requests: {
        GET: 0, POST: 0, PUT: 0, DELETE: 0, PATCH: 0, OPTIONS: 0, HEAD: 0
      },
      
      // Status codes
      statusCodes: {},
      statusCodeGroups: {
        '2xx': 0,
        '3xx': 0,
        '4xx': 0,
        '5xx': 0
      },
      
      // Route analytics
      routes: {},
      routePerformance: {},
      
      // Client analytics
      userAgents: {},
      ipAddresses: {},
      topClients: [],
      
      // Error analytics
      errorTypes: {},
      errorMessages: {},
      errorRoutes: {},
      
      // Time-based analytics
      requestsPerMinute: {},
      requestsPerHour: {},
      peakHours: [],
      
      // System metrics
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      
      // Database metrics
      databaseOperations: {
        reads: 0,
        writes: 0,
        errors: 0
      },
      
      // Cache metrics
      cacheHits: 0,
      cacheMisses: 0,
      cacheHitRate: 0,
      
      // Security metrics
      securityEvents: {
        suspiciousIPs: [],
        rateLimitViolations: 0,
        authenticationFailures: 0
      },
      
      // Business metrics
      businessMetrics: {
        activeUsers: 0,
        sessionDuration: 0,
        conversionRate: 0
      },
      
      startTime: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Update metrics (base implementation)
   * This will be extended by the metrics module
   */
  updateMetrics(logEntry) {
    // Basic metrics
    this.metrics.totalRequests++;
    
    // Track HTTP methods
    if (logEntry.method) {
      const method = logEntry.method.toUpperCase();
      if (!this.metrics.requests[method]) {
        this.metrics.requests[method] = 0;
      }
      this.metrics.requests[method]++;
    }
    
    // Track status codes
    if (logEntry.statusCode) {
      const statusCode = logEntry.statusCode;
      if (!this.metrics.statusCodes[statusCode]) {
        this.metrics.statusCodes[statusCode] = 0;
      }
      this.metrics.statusCodes[statusCode]++;
      
      // Track status code groups
      const statusGroup = Math.floor(statusCode / 100) + 'xx';
      if (!this.metrics.statusCodeGroups[statusGroup]) {
        this.metrics.statusCodeGroups[statusGroup] = 0;
      }
      this.metrics.statusCodeGroups[statusGroup]++;
      
      // Track errors and success
      if (statusCode >= 400) {
        this.metrics.totalErrors++;
      } else if (statusCode >= 200 && statusCode < 300) {
        this.metrics.totalSuccess++;
      }
    }
    
    // Track routes
    if (logEntry.url || logEntry.path) {
      const route = logEntry.url || logEntry.path;
      if (!this.metrics.routes[route]) {
        this.metrics.routes[route] = 0;
      }
      this.metrics.routes[route]++;
    }
    
    // Track response time
    if (logEntry.responseTime) {
      const responseTime = logEntry.responseTime;
      this.metrics.averageResponseTime = 
        (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests;
      
      this.metrics.minResponseTime = Math.min(this.metrics.minResponseTime, responseTime);
      this.metrics.maxResponseTime = Math.max(this.metrics.maxResponseTime, responseTime);
    }
    
    // Track user agents
    if (logEntry.userAgent) {
      if (!this.metrics.userAgents[logEntry.userAgent]) {
        this.metrics.userAgents[logEntry.userAgent] = 0;
      }
      this.metrics.userAgents[logEntry.userAgent]++;
    }
    
    // Track IP addresses
    if (logEntry.ip) {
      if (!this.metrics.ipAddresses[logEntry.ip]) {
        this.metrics.ipAddresses[logEntry.ip] = 0;
      }
      this.metrics.ipAddresses[logEntry.ip]++;
    }
    
    // Update last updated timestamp
    this.metrics.lastUpdated = new Date().toISOString();
  }

  /**
   * Get metrics (base implementation)
   */
  getMetrics() {
    // Convert routes object to top routes array for dashboard
    const topRoutes = Object.entries(this.metrics.routes || {})
      .map(([route, count]) => ({ route, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 routes
    
    return {
      ...this.metrics,
      uptime: Date.now() - new Date(this.metrics.startTime).getTime(),
      memoryUsage: process.memoryUsage(),
      // Add topRoutes for dashboard
      topRoutes: topRoutes,
      storage: {
        memoryLogs: this.memoryLogs.length,
        archivedLogs: this.archivedLogs.length,
        totalCapacity: this.config.maxMemoryLogs + this.config.maxArchiveLogs,
        persistenceEnabled: this.config.enablePersistence,
        distributedEnabled: this.config.enableDistributed,
        databaseEnabled: !!this.config.database
      },
      errorRate: this.metrics.totalRequests > 0 ? 
        (this.metrics.totalErrors / this.metrics.totalRequests * 100).toFixed(2) : 0,
      
      // System health
      systemHealth: {
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
        uptime: process.uptime(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      },
      
      // Business metrics
      businessMetrics: {
        totalRequests: this.metrics.totalRequests,
        totalErrors: this.metrics.totalErrors,
        totalSuccess: this.metrics.totalSuccess,
        totalWarnings: this.metrics.totalWarnings,
        errorRate: this.metrics.totalRequests > 0 ? (this.metrics.totalErrors / this.metrics.totalRequests * 100) : 0,
        successRate: this.metrics.totalRequests > 0 ? (this.metrics.totalSuccess / this.metrics.totalRequests * 100) : 0,
        averageResponseTime: this.metrics.averageResponseTime,
        throughput: this.metrics.totalRequests / (Date.now() - new Date(this.metrics.startTime).getTime()) * 1000
      },
      
      // Sampling information
      sampling: this.getSamplingStats()
    };
  }

  /**
   * Shutdown (base implementation)
   */
  async shutdown() {
    // console.log('🛑 Base LogStore shutting down...');
    this.emit('shutdown');
  }

  /**
   * Get system health information
   */
  getSystemHealth() {
    const memoryUsage = process.memoryUsage();
    
    // Get the actual heap limit - check if heapLimit is available, otherwise use 8GB default
    let heapLimit = memoryUsage.heapLimit;
    
    // If heapLimit is not available or is 0, use the 8GB default from sherlock-BE
    if (!heapLimit || heapLimit === 0) {
      // Check if we're running with the 8GB heap limit from sherlock-BE
      const v8Flags = process.execArgv || [];
      const maxOldSpaceSize = v8Flags.find(arg => arg.includes('--max-old-space-size'));
      
      if (maxOldSpaceSize) {
        const sizeMatch = maxOldSpaceSize.match(/--max-old-space-size=(\d+)/);
        if (sizeMatch) {
          heapLimit = parseInt(sizeMatch[1]) * 1024 * 1024; // Convert MB to bytes
        }
      }
      
      // If still not found, use 8GB default
      if (!heapLimit || heapLimit === 0) {
        heapLimit = 8 * 1024 * 1024 * 1024; // 8GB in bytes
      }
    }
    
    return {
      status: 'healthy',
      uptime: process.uptime(),
      memory: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        heapLimit: heapLimit,
        heapUtilization: (memoryUsage.heapUsed / heapLimit * 100).toFixed(1),
        external: memoryUsage.external,
        rss: memoryUsage.rss
      },
      cpu: process.cpuUsage(),
      platform: process.platform,
      version: process.version,
      pid: process.pid
    };
  }
} 