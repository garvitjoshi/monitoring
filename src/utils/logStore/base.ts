import EventEmitter from 'events';

/**
 * Log entry interface
 */
export interface LogEntry {
  level: string;
  message: string;
  timestamp: string;
  method?: string;
  url?: string;
  path?: string;
  statusCode?: number;
  responseTime?: number;
  instanceId?: string;
  source?: string;
  ip?: string;
  userAgent?: string;
  requestBody?: any;
  responseBody?: any;
  body?: any;
  data?: any;
  id?: string;
  route?: string;
  persistent?: boolean;
  createdAt?: Date;
}

/**
 * Log store configuration interface
 */
export interface LogStoreConfig {
  // Memory settings
  maxMemoryLogs?: number;
  maxArchiveLogs?: number;
  
  // Persistence settings
  enablePersistence?: boolean;
  persistenceDir?: string;
  flushInterval?: number;
  
  // Distributed settings
  enableDistributed?: boolean;
  redisUrl?: string;
  instanceId?: string;
  
  // Performance settings
  enableCompression?: boolean;
  enableSampling?: boolean;
  samplingRate?: number;
  
  // Database settings
  database?: {
    type: string;
    url: string;
    database: string;
    collection?: string;
  };
  
  // Memory optimization settings
  memoryPoolSize?: number;
  gcInterval?: number;
  gcThreshold?: number;
  
  // Metrics settings
  metricsInterval?: number;
  anomalyThreshold?: number;
}

/**
 * Metrics interface
 */
export interface Metrics {
  // Basic metrics
  totalRequests: number;
  totalErrors: number;
  totalWarnings: number;
  totalSuccess: number;
  
  // Performance metrics
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  responseTimePercentiles: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
  };
  
  // Request metrics
  requests: {
    GET: number;
    POST: number;
    PUT: number;
    DELETE: number;
    PATCH: number;
    OPTIONS: number;
    HEAD: number;
  };
  
  // Status codes
  statusCodes: Record<string, number>;
  statusCodeGroups: {
    '2xx': number;
    '3xx': number;
    '4xx': number;
    '5xx': number;
  };
  
  // Route analytics
  routes: Record<string, number>;
  routePerformance: Record<string, any>;
  
  // Client analytics
  userAgents: Record<string, number>;
  ipAddresses: Record<string, number>;
  topClients: any[];
  
  // Error analytics
  errorTypes: Record<string, number>;
  errorMessages: Record<string, number>;
  errorRoutes: Record<string, number>;
  
  // Time-based analytics
  requestsPerMinute: Record<string, number>;
  requestsPerHour: Record<string, number>;
  peakHours: string[];
  
  // System metrics
  memoryUsage: NodeJS.MemoryUsage;
  cpuUsage: NodeJS.CpuUsage;
  
  // Database metrics
  databaseOperations: {
    reads: number;
    writes: number;
    errors: number;
  };
  
  // Cache metrics
  cacheHits: number;
  cacheMisses: number;
  cacheHitRate: number;
  
  // Security metrics
  securityEvents: {
    suspiciousIPs: string[];
    rateLimitViolations: number;
    authenticationFailures: number;
  };
  
  // Business metrics
  businessMetrics: {
    activeUsers: number;
    sessionDuration: number;
    conversionRate: number;
  };
  
  startTime: string;
  lastUpdated: string;
}

/**
 * Get logs options interface
 */
export interface GetLogsOptions {
  limit?: number;
  offset?: number;
  level?: string;
  method?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  route?: string;
  includeArchived?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Get logs result interface
 */
export interface GetLogsResult {
  logs: LogEntry[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
}

/**
 * Sampling statistics interface
 */
export interface SamplingStats {
  enabled: boolean;
  rate: number;
  skippedPercentage: string;
}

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
  protected config: LogStoreConfig;
  protected memoryLogs: LogEntry[];
  protected archivedLogs: LogEntry[];
  protected metrics: Metrics;

  constructor(options: LogStoreConfig = {}) {
    super();
    
    // Core configuration with defaults
    this.config = {
      // Memory settings
      maxMemoryLogs: options.maxMemoryLogs || 1000,
      maxArchiveLogs: options.maxArchiveLogs || 10000,
      
      // Persistence settings
      enablePersistence: options.enablePersistence ?? true,
      persistenceDir: options.persistenceDir || './logs/monitoring',
      flushInterval: options.flushInterval || 30000, // 30 seconds
      
      // Distributed settings
      enableDistributed: options.enableDistributed ?? false,
      redisUrl: options.redisUrl,
      instanceId: options.instanceId || `instance-${Math.random().toString(36).substr(2, 9)}`,
      
      // Performance settings
      enableCompression: options.enableCompression ?? false,
      enableSampling: options.enableSampling ?? false,
      samplingRate: options.samplingRate || 0.1, // 10% sampling for high traffic
      
      // Database settings
      database: options.database,
      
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
   * Initialize the base log store
   * This method will be overridden by child classes
   */
  async initialize(): Promise<void> {
    try {
      console.log(`🚀 Base LogStore initialized:
        📋 Memory: ${this.config.maxMemoryLogs} logs
        💾 Archive: ${this.config.maxArchiveLogs} logs  
        🔄 Persistence: ${this.config.enablePersistence ? 'ON' : 'OFF'}
        🌐 Distributed: ${this.config.enableDistributed ? 'ON' : 'OFF'}
        🗄️ Database: ${this.config.database ? this.config.database.type.toUpperCase() : 'OFF'}
        📊 Sampling: ${this.config.enableSampling ? `${this.config.samplingRate! * 100}%` : 'OFF'}`);
      
    } catch (error) {
      console.error('❌ Failed to initialize Base LogStore:', error);
      // Fallback to memory-only mode
      this.config.enablePersistence = false;
      this.config.enableDistributed = false;
      this.config.database = undefined;
    }
  }

  /**
   * Add a log entry (base implementation)
   * This method will be extended by child classes
   */
  addLog(logEntry: LogEntry): void {
    // Apply sampling for high-traffic scenarios
    if (this.config.enableSampling && Math.random() > this.config.samplingRate!) {
      // Log sampling activity occasionally (1% of skipped logs to avoid spam)
      if (Math.random() < 0.01) {
        console.log(`📊 [Sampling] Skipped log: ${logEntry.method} ${logEntry.url} (${(this.config.samplingRate! * 100).toFixed(0)}% sampling active)`);
      }
      return; // Skip this log
    }

    // Add instance information for distributed setups
    const enhancedLogEntry: LogEntry = {
      ...logEntry,
      instanceId: this.config.instanceId,
      persistent: this.config.enablePersistence
    };

    // Add to memory (hot storage)
    this.memoryLogs.unshift(enhancedLogEntry);
    
    // Maintain memory limits with tiered storage
    if (this.memoryLogs.length > this.config.maxMemoryLogs!) {
      const oldLog = this.memoryLogs.pop()!;
      
      // Move to archive instead of discarding
      this.archivedLogs.unshift(oldLog);
      if (this.archivedLogs.length > this.config.maxArchiveLogs!) {
        this.archivedLogs.pop();
      }
    }
    
    // Update metrics
    this.updateMetrics(enhancedLogEntry);
    
    // Emit for real-time updates
    this.emit('newLog', enhancedLogEntry);
  }

  /**
   * Get logs with filtering (base implementation)
   */
  getLogs(options: GetLogsOptions = {}): GetLogsResult {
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
      includeArchived = false,
      sortBy = 'timestamp',
      sortOrder = 'desc'
    } = options;

    // Combine memory and archived logs if requested
    let allLogs: LogEntry[] = [...this.memoryLogs];
    if (includeArchived) {
      allLogs = [...this.memoryLogs, ...this.archivedLogs];
    }

    // Apply filters
    let filteredLogs: LogEntry[] = [...allLogs];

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

    // Apply sorting
    filteredLogs.sort((a, b) => {
      const aValue = a[sortBy as keyof LogEntry];
      const bValue = b[sortBy as keyof LogEntry];
      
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
  async clearLogs(options: { clearPersisted?: boolean; clearArchived?: boolean } = {}): Promise<void> {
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
  getSamplingStats(): SamplingStats {
    if (!this.config.enableSampling) {
      return {
        enabled: false,
        rate: 0,
        skippedPercentage: '0'
      };
    }

    return {
      enabled: true,
      rate: this.config.samplingRate!,
      skippedPercentage: ((1 - this.config.samplingRate!) * 100).toFixed(0)
    };
  }

  /**
   * Initialize metrics (base implementation)
   */
  initializeMetrics(): Metrics {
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
  updateMetrics(logEntry: LogEntry): void {
    // Basic metrics
    this.metrics.totalRequests++;
    
    // Update last updated timestamp
    this.metrics.lastUpdated = new Date().toISOString();
  }

  /**
   * Get metrics (base implementation)
   */
  getMetrics(): Metrics & {
    uptime: number;
    memoryUsage: NodeJS.MemoryUsage;
    storage: {
      memoryLogs: number;
      archivedLogs: number;
      totalCapacity: number;
      persistenceEnabled: boolean;
      distributedEnabled: boolean;
      databaseEnabled: boolean;
    };
    errorRate: string;
    systemHealth: {
      memoryUsage: NodeJS.MemoryUsage;
      cpuUsage: NodeJS.CpuUsage;
      uptime: number;
      nodeVersion: string;
      platform: string;
      arch: string;
    };
    businessMetrics: {
      totalRequests: number;
      totalErrors: number;
      totalSuccess: number;
      totalWarnings: number;
      errorRate: number;
      successRate: number;
      averageResponseTime: number;
      throughput: number;
    };
    sampling: SamplingStats;
  } {
    return {
      ...this.metrics,
      uptime: Date.now() - new Date(this.metrics.startTime).getTime(),
      memoryUsage: process.memoryUsage(),
      storage: {
        memoryLogs: this.memoryLogs.length,
        archivedLogs: this.archivedLogs.length,
        totalCapacity: this.config.maxMemoryLogs! + this.config.maxArchiveLogs!,
        persistenceEnabled: this.config.enablePersistence!,
        distributedEnabled: this.config.enableDistributed!,
        databaseEnabled: !!this.config.database
      },
      errorRate: this.metrics.totalRequests > 0 ? 
        (this.metrics.totalErrors / this.metrics.totalRequests * 100).toFixed(2) : '0',
      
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
  async shutdown(): Promise<void> {
    console.log('🛑 Base LogStore shutting down...');
    this.emit('shutdown');
  }
} 