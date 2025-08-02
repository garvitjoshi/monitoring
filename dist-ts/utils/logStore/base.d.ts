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
    maxMemoryLogs?: number;
    maxArchiveLogs?: number;
    enablePersistence?: boolean;
    persistenceDir?: string;
    flushInterval?: number;
    enableDistributed?: boolean;
    redisUrl?: string;
    instanceId?: string;
    enableCompression?: boolean;
    enableSampling?: boolean;
    samplingRate?: number;
    database?: {
        type: string;
        url: string;
        database: string;
        collection?: string;
    };
    memoryPoolSize?: number;
    gcInterval?: number;
    gcThreshold?: number;
    metricsInterval?: number;
    anomalyThreshold?: number;
}
/**
 * Metrics interface
 */
export interface Metrics {
    totalRequests: number;
    totalErrors: number;
    totalWarnings: number;
    totalSuccess: number;
    averageResponseTime: number;
    minResponseTime: number;
    maxResponseTime: number;
    responseTimePercentiles: {
        p50: number;
        p90: number;
        p95: number;
        p99: number;
    };
    requests: {
        GET: number;
        POST: number;
        PUT: number;
        DELETE: number;
        PATCH: number;
        OPTIONS: number;
        HEAD: number;
    };
    statusCodes: Record<string, number>;
    statusCodeGroups: {
        '2xx': number;
        '3xx': number;
        '4xx': number;
        '5xx': number;
    };
    routes: Record<string, number>;
    routePerformance: Record<string, any>;
    userAgents: Record<string, number>;
    ipAddresses: Record<string, number>;
    topClients: any[];
    errorTypes: Record<string, number>;
    errorMessages: Record<string, number>;
    errorRoutes: Record<string, number>;
    requestsPerMinute: Record<string, number>;
    requestsPerHour: Record<string, number>;
    peakHours: string[];
    memoryUsage: NodeJS.MemoryUsage;
    cpuUsage: NodeJS.CpuUsage;
    databaseOperations: {
        reads: number;
        writes: number;
        errors: number;
    };
    cacheHits: number;
    cacheMisses: number;
    cacheHitRate: number;
    securityEvents: {
        suspiciousIPs: string[];
        rateLimitViolations: number;
        authenticationFailures: number;
    };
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
export declare class BaseLogStore extends EventEmitter {
    protected config: LogStoreConfig;
    protected memoryLogs: LogEntry[];
    protected archivedLogs: LogEntry[];
    protected metrics: Metrics;
    constructor(options?: LogStoreConfig);
    /**
     * Initialize the base log store
     * This method will be overridden by child classes
     */
    initialize(): Promise<void>;
    /**
     * Add a log entry (base implementation)
     * This method will be extended by child classes
     */
    addLog(logEntry: LogEntry): void;
    /**
     * Get logs with filtering (base implementation)
     */
    getLogs(options?: GetLogsOptions): GetLogsResult;
    /**
     * Clear logs (base implementation)
     */
    clearLogs(options?: {
        clearPersisted?: boolean;
        clearArchived?: boolean;
    }): Promise<void>;
    /**
     * Get sampling statistics
     */
    getSamplingStats(): SamplingStats;
    /**
     * Initialize metrics (base implementation)
     */
    initializeMetrics(): Metrics;
    /**
     * Update metrics (base implementation)
     * This will be extended by the metrics module
     */
    updateMetrics(logEntry: LogEntry): void;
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
    };
    /**
     * Shutdown (base implementation)
     */
    shutdown(): Promise<void>;
}
//# sourceMappingURL=base.d.ts.map