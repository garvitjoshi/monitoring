/**
 * Metrics calculation utilities for monitoring
 */
export class MetricsCalculator {
    metrics: {
        totalRequests: number;
        totalErrors: number;
        averageResponseTime: number;
        requests: {
            GET: number;
            POST: number;
            PUT: number;
            DELETE: number;
            PATCH: number;
            OPTIONS: number;
            HEAD: number;
        };
        statusCodes: {};
        routes: {};
        clients: {};
        errors: {};
        timeAnalytics: {};
        startTime: string;
        responseTimePercentiles: {
            p50: number;
            p90: number;
            p95: number;
            p99: number;
        };
    };
    initializeMetrics(): {
        totalRequests: number;
        totalErrors: number;
        averageResponseTime: number;
        requests: {
            GET: number;
            POST: number;
            PUT: number;
            DELETE: number;
            PATCH: number;
            OPTIONS: number;
            HEAD: number;
        };
        statusCodes: {};
        routes: {};
        clients: {};
        errors: {};
        timeAnalytics: {};
        startTime: string;
        responseTimePercentiles: {
            p50: number;
            p90: number;
            p95: number;
            p99: number;
        };
    };
    updateMetrics(logEntry: any): void;
    updateTopClients(logEntry: any): void;
    updateErrorAnalytics(logEntry: any): void;
    updateTimeAnalytics(logEntry: any): void;
    calculateResponseTimePercentiles(): void;
    getResponseTimes(): never[];
    getTopRoutes(limit?: number): {
        route: string;
        count: any;
    }[];
    getPerformanceMetrics(): {
        totalRequests: number;
        totalErrors: number;
        errorRate: string | number;
        averageResponseTime: number;
        responseTimePercentiles: {
            p50: number;
            p90: number;
            p95: number;
            p99: number;
        };
    };
    getClientAnalytics(): {
        ip: string;
        requests: any;
        errors: any;
        errorRate: string | number;
        averageResponseTime: number;
        lastSeen: any;
    }[];
    getErrorAnalytics(): {
        totalErrors: number;
        errorsByType: {};
        topErrors: {
            error: string;
            count: any;
        }[];
    };
    getTimeAnalytics(): {
        requestsByHour: {};
        peakHour: [string, any] | [number, number];
    };
    getMetrics(): {
        uptime: number;
        memoryUsage: NodeJS.MemoryUsage;
        topRoutes: {
            route: string;
            count: any;
        }[];
        performance: {
            totalRequests: number;
            totalErrors: number;
            errorRate: string | number;
            averageResponseTime: number;
            responseTimePercentiles: {
                p50: number;
                p90: number;
                p95: number;
                p99: number;
            };
        };
        clients: {
            ip: string;
            requests: any;
            errors: any;
            errorRate: string | number;
            averageResponseTime: number;
            lastSeen: any;
        }[];
        errors: {
            totalErrors: number;
            errorsByType: {};
            topErrors: {
                error: string;
                count: any;
            }[];
        };
        timeAnalytics: {
            requestsByHour: {};
            peakHour: [string, any] | [number, number];
        };
        totalRequests: number;
        totalErrors: number;
        averageResponseTime: number;
        requests: {
            GET: number;
            POST: number;
            PUT: number;
            DELETE: number;
            PATCH: number;
            OPTIONS: number;
            HEAD: number;
        };
        statusCodes: {};
        routes: {};
        startTime: string;
        responseTimePercentiles: {
            p50: number;
            p90: number;
            p95: number;
            p99: number;
        };
    };
    reset(): void;
}
//# sourceMappingURL=metrics.d.ts.map