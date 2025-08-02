/**
 * Metrics LogStore Module
 *
 * Handles advanced analytics and metrics with:
 * - Real-time metrics calculation
 * - Performance analytics
 * - Business intelligence
 * - Anomaly detection
 */
export class MetricsLogStore extends DatabaseLogStore {
    metricsInterval: any;
    anomalyThreshold: any;
    performanceMetrics: Map<any, any>;
    businessMetrics: Map<any, any>;
    anomalyDetector: Map<any, any>;
    /**
     * Start periodic metrics calculation
     */
    startMetricsCalculation(): void;
    /**
     * Override updateMetrics to include advanced calculations
     */
    updateMetrics(logEntry: any): void;
    /**
     * Update performance metrics
     */
    updatePerformanceMetrics(logEntry: any): void;
    /**
     * Update business metrics
     */
    updateBusinessMetrics(logEntry: any): void;
    /**
     * Detect anomalies in log patterns
     */
    detectAnomalies(logEntry: any): void;
    /**
     * Calculate percentiles for performance metrics
     */
    calculatePercentiles(metrics: any): void;
    /**
     * Get advanced performance metrics
     */
    getAdvancedMetrics(): {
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
    /**
     * Find peak hour from request rate data
     */
    findPeakHour(rateMetrics: any): {
        hour: any;
        requests: number;
    };
    /**
     * Get anomaly summary
     */
    getAnomalySummary(): {
        responseTimeAnomalies: number;
        errorRateAnomalies: number;
        lastAnomaly: null;
    };
    /**
     * Get real-time analytics
     */
    getRealTimeAnalytics(): {
        currentTime: string;
        requestsThisMinute: any;
        errorsThisMinute: any;
        errorRateThisMinute: string | number;
        activeUsers: any;
    };
    /**
     * Generate performance report
     */
    generatePerformanceReport(): {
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
    };
    /**
     * Generate recommendations based on metrics
     */
    generateRecommendations(metrics: any): {
        type: string;
        severity: string;
        message: string;
        metric: string;
        value: any;
    }[];
    /**
     * Export metrics to different formats
     */
    exportMetrics(format?: string): string | {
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
    };
}
import { DatabaseLogStore } from './database.js';
//# sourceMappingURL=metrics.d.ts.map