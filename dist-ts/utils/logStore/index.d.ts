/**
 * Main LogStore Class
 *
 * This is the unified interface that combines all modules:
 * - Base functionality (BaseLogStore)
 * - Memory optimization (MemoryLogStore)
 * - File persistence (PersistentLogStore)
 * - Database storage (DatabaseLogStore)
 * - Advanced metrics (MetricsLogStore)
 *
 * This maintains full backward compatibility with the original persistentLogStore.js
 */
export class LogStore extends MetricsLogStore {
    /**
     * Initialize the complete log store system
     */
    initializeComplete(): Promise<void>;
    /**
     * Wait for all async initializations to complete
     */
    waitForInitialization(): Promise<void>;
    /**
     * Get comprehensive system status
     */
    getSystemStatus(): {
        memory: {
            memoryPool: {
                size: number;
                capacity: any;
                utilization: string;
            };
            logs: {
                memory: number;
                archived: number;
                total: number;
            };
            system: {
                heapUsed: number;
                heapTotal: number;
                heapUtilization: string;
                external: number;
                rss: number;
            };
        };
        persistence: Promise<{
            enabled: boolean | undefined;
            directory: string | undefined;
            files: {
                log: {
                    path: string;
                    size: number;
                    sizeMB: string;
                };
                archive: {
                    path: string;
                    size: number;
                    sizeMB: string;
                };
            };
            totalSize: number;
            totalSizeMB: string;
            error?: never;
        } | {
            enabled: boolean;
            error: any;
            directory?: never;
            files?: never;
            totalSize?: never;
            totalSizeMB?: never;
        }>;
        database: Promise<{
            enabled: boolean;
            database?: never;
            collection?: never;
            operations?: never;
            error?: never;
        } | {
            enabled: boolean;
            database: {
                name: string;
                collections: any;
                dataSize: any;
                storageSize: any;
                indexes: any;
                indexSize: any;
            };
            collection: {
                name: string;
                count: any;
                size: any;
                avgObjSize: any;
                storageSize: any;
                indexes: any;
                indexSize: any;
            };
            operations: {
                reads: number;
                writes: number;
                errors: number;
            };
            error?: never;
        } | {
            enabled: boolean;
            error: any;
            database?: never;
            collection?: never;
            operations?: never;
        }>;
        metrics: {
            performance: {
                responseTime: {
                    average: number;
                    min: any;
                    max: any;
                    percentiles: any;
                    samples: any;
                };
            } | {
                responseTime?: never;
            };
            business: {
                activeUsers: any;
                topRoutes: {
                    route: any;
                    count: any;
                }[];
                topErrors: {
                    error: any;
                    count: any;
                }[];
            };
            requestRate: {
                totalRequests: any;
                totalErrors: any;
                averageErrorRate: number;
                peakHour: {
                    hour: any;
                    requests: number;
                };
            } | {
                totalRequests?: never;
                totalErrors?: never;
                averageErrorRate?: never;
                peakHour?: never;
            };
            anomalies: {
                responseTimeAnomalies: number;
                errorRateAnomalies: number;
                lastAnomaly: null;
            };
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
                "2xx": number;
                "3xx": number;
                "4xx": number;
                "5xx": number;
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
            } & {
                totalRequests: number;
                totalErrors: number;
                totalSuccess: number;
                totalWarnings: number;
                errorRate: number;
                successRate: number;
                averageResponseTime: number;
                throughput: number;
            };
            startTime: string;
            lastUpdated: string;
            uptime: number;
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
            sampling: import("./base.js").SamplingStats;
        };
        realTime: {
            currentTime: string;
            requestsThisMinute: any;
            errorsThisMinute: any;
            errorRateThisMinute: string | number;
            activeUsers: any;
        };
        configuration: {
            memoryLogs: number | undefined;
            archivedLogs: number | undefined;
            persistence: boolean | undefined;
            distributed: boolean | undefined;
            database: boolean;
            sampling: boolean | undefined;
            samplingRate: number | undefined;
        };
    };
    /**
     * Get all available statistics
     */
    getAllStats(): Promise<{
        system: {
            memory: {
                memoryPool: {
                    size: number;
                    capacity: any;
                    utilization: string;
                };
                logs: {
                    memory: number;
                    archived: number;
                    total: number;
                };
                system: {
                    heapUsed: number;
                    heapTotal: number;
                    heapUtilization: string;
                    external: number;
                    rss: number;
                };
            };
            persistence: Promise<{
                enabled: boolean | undefined;
                directory: string | undefined;
                files: {
                    log: {
                        path: string;
                        size: number;
                        sizeMB: string;
                    };
                    archive: {
                        path: string;
                        size: number;
                        sizeMB: string;
                    };
                };
                totalSize: number;
                totalSizeMB: string;
                error?: never;
            } | {
                enabled: boolean;
                error: any;
                directory?: never;
                files?: never;
                totalSize?: never;
                totalSizeMB?: never;
            }>;
            database: Promise<{
                enabled: boolean;
                database?: never;
                collection?: never;
                operations?: never;
                error?: never;
            } | {
                enabled: boolean;
                database: {
                    name: string;
                    collections: any;
                    dataSize: any;
                    storageSize: any;
                    indexes: any;
                    indexSize: any;
                };
                collection: {
                    name: string;
                    count: any;
                    size: any;
                    avgObjSize: any;
                    storageSize: any;
                    indexes: any;
                    indexSize: any;
                };
                operations: {
                    reads: number;
                    writes: number;
                    errors: number;
                };
                error?: never;
            } | {
                enabled: boolean;
                error: any;
                database?: never;
                collection?: never;
                operations?: never;
            }>;
            metrics: {
                performance: {
                    responseTime: {
                        average: number;
                        min: any;
                        max: any;
                        percentiles: any;
                        samples: any;
                    };
                } | {
                    responseTime?: never;
                };
                business: {
                    activeUsers: any;
                    topRoutes: {
                        route: any;
                        count: any;
                    }[];
                    topErrors: {
                        error: any;
                        count: any;
                    }[];
                };
                requestRate: {
                    totalRequests: any;
                    totalErrors: any;
                    averageErrorRate: number;
                    peakHour: {
                        hour: any;
                        requests: number;
                    };
                } | {
                    totalRequests?: never;
                    totalErrors?: never;
                    averageErrorRate?: never;
                    peakHour?: never;
                };
                anomalies: {
                    responseTimeAnomalies: number;
                    errorRateAnomalies: number;
                    lastAnomaly: null;
                };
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
                    "2xx": number;
                    "3xx": number;
                    "4xx": number;
                    "5xx": number;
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
                } & {
                    totalRequests: number;
                    totalErrors: number;
                    totalSuccess: number;
                    totalWarnings: number;
                    errorRate: number;
                    successRate: number;
                    averageResponseTime: number;
                    throughput: number;
                };
                startTime: string;
                lastUpdated: string;
                uptime: number;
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
                sampling: import("./base.js").SamplingStats;
            };
            realTime: {
                currentTime: string;
                requestsThisMinute: any;
                errorsThisMinute: any;
                errorRateThisMinute: string | number;
                activeUsers: any;
            };
            configuration: {
                memoryLogs: number | undefined;
                archivedLogs: number | undefined;
                persistence: boolean | undefined;
                distributed: boolean | undefined;
                database: boolean;
                sampling: boolean | undefined;
                samplingRate: number | undefined;
            };
        };
        memory: {
            memoryPool: {
                size: number;
                capacity: any;
                utilization: string;
            };
            logs: {
                memory: number;
                archived: number;
                total: number;
            };
            system: {
                heapUsed: number;
                heapTotal: number;
                heapUtilization: string;
                external: number;
                rss: number;
            };
        };
        persistence: {
            enabled: boolean | undefined;
            directory: string | undefined;
            files: {
                log: {
                    path: string;
                    size: number;
                    sizeMB: string;
                };
                archive: {
                    path: string;
                    size: number;
                    sizeMB: string;
                };
            };
            totalSize: number;
            totalSizeMB: string;
            error?: never;
        } | {
            enabled: boolean;
            error: any;
            directory?: never;
            files?: never;
            totalSize?: never;
            totalSizeMB?: never;
        };
        database: {
            enabled: boolean;
            database?: never;
            collection?: never;
            operations?: never;
            error?: never;
        } | {
            enabled: boolean;
            database: {
                name: string;
                collections: any;
                dataSize: any;
                storageSize: any;
                indexes: any;
                indexSize: any;
            };
            collection: {
                name: string;
                count: any;
                size: any;
                avgObjSize: any;
                storageSize: any;
                indexes: any;
                indexSize: any;
            };
            operations: {
                reads: number;
                writes: number;
                errors: number;
            };
            error?: never;
        } | {
            enabled: boolean;
            error: any;
            database?: never;
            collection?: never;
            operations?: never;
        };
        metrics: {
            performance: {
                responseTime: {
                    average: number;
                    min: any;
                    max: any;
                    percentiles: any;
                    samples: any;
                };
            } | {
                responseTime?: never;
            };
            business: {
                activeUsers: any;
                topRoutes: {
                    route: any;
                    count: any;
                }[];
                topErrors: {
                    error: any;
                    count: any;
                }[];
            };
            requestRate: {
                totalRequests: any;
                totalErrors: any;
                averageErrorRate: number;
                peakHour: {
                    hour: any;
                    requests: number;
                };
            } | {
                totalRequests?: never;
                totalErrors?: never;
                averageErrorRate?: never;
                peakHour?: never;
            };
            anomalies: {
                responseTimeAnomalies: number;
                errorRateAnomalies: number;
                lastAnomaly: null;
            };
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
                "2xx": number;
                "3xx": number;
                "4xx": number;
                "5xx": number;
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
            } & {
                totalRequests: number;
                totalErrors: number;
                totalSuccess: number;
                totalWarnings: number;
                errorRate: number;
                successRate: number;
                averageResponseTime: number;
                throughput: number;
            };
            startTime: string;
            lastUpdated: string;
            uptime: number;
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
            sampling: import("./base.js").SamplingStats;
        };
        realTime: {
            currentTime: string;
            requestsThisMinute: any;
            errorsThisMinute: any;
            errorRateThisMinute: string | number;
            activeUsers: any;
        };
    }>;
    /**
     * Export all data in various formats
     */
    exportAllData(format?: string, options?: {}): Promise<string | {
        summary: {
            totalRequests: number;
            totalErrors: number;
            errorRate: string;
            averageResponseTime: number;
            activeUsers: any;
        };
        performance: {
            responseTime: {};
            requestRate: {
                totalRequests: any;
                totalErrors: any;
                averageErrorRate: number;
                peakHour: {
                    hour: any;
                    requests: number;
                };
            } | {
                totalRequests?: never;
                totalErrors?: never;
                averageErrorRate?: never;
                peakHour?: never;
            };
        };
        business: {
            topRoutes: {
                route: any;
                count: any;
            }[];
            topErrors: {
                error: any;
                count: any;
            }[];
        };
        recommendations: {
            type: string;
            severity: string;
            message: string;
            metric: string;
            value: any;
        }[];
    }>;
    /**
     * Health check for the entire system
     */
    healthCheck(): Promise<{
        status: string;
        timestamp: string;
        components: {
            memory: string;
            persistence: string;
            database: string;
            metrics: string;
        };
        issues: never[];
    }>;
    /**
     * Optimize the entire system
     */
    optimizeSystem(): Promise<void>;
    /**
     * Get system recommendations
     */
    getSystemRecommendations(): {
        type: string;
        severity: string;
        message: string;
        action: string;
    }[];
}
export default LogStore;
export { BaseLogStore } from "./base.js";
export { MemoryLogStore } from "./memory.js";
export { PersistentLogStore } from "./persistence.js";
export { DatabaseLogStore } from "./database.js";
export { MetricsLogStore } from "./metrics.js";
import { MetricsLogStore } from './metrics.js';
//# sourceMappingURL=index.d.ts.map