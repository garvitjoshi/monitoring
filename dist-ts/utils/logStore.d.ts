/**
 * In-memory log store with circular buffer
 */
export class LogStore extends EventEmitter<[never]> {
    constructor(maxLogs?: number);
    maxLogs: number;
    logs: any[];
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
        startTime: string;
    };
    addLog(logEntry: any): void;
    updateMetrics(logEntry: any): void;
    getLogs(options?: {}): {
        logs: any[];
        total: number;
        offset: any;
        limit: any;
        hasMore: boolean;
    };
    getLogById(id: any): any;
    getMetrics(): {
        uptime: number;
        memoryUsage: NodeJS.MemoryUsage;
        topRoutes: {
            route: string;
            count: any;
        }[];
        errorRate: string | number;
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
    };
    getTopRoutes(limit?: number): {
        route: string;
        count: any;
    }[];
    clearLogs(): void;
    exportLogs(format?: string): string;
    exportToCsv(): string;
}
import EventEmitter from 'events';
//# sourceMappingURL=logStore.d.ts.map