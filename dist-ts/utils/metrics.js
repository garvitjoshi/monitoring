/**
 * Metrics calculation utilities for monitoring
 */
export class MetricsCalculator {
    constructor() {
        this.metrics = this.initializeMetrics();
    }
    initializeMetrics() {
        return {
            totalRequests: 0,
            totalErrors: 0,
            averageResponseTime: 0,
            requests: {
                GET: 0,
                POST: 0,
                PUT: 0,
                DELETE: 0,
                PATCH: 0,
                OPTIONS: 0,
                HEAD: 0
            },
            statusCodes: {},
            routes: {},
            clients: {},
            errors: {},
            timeAnalytics: {},
            startTime: new Date().toISOString(),
            responseTimePercentiles: {
                p50: 0,
                p90: 0,
                p95: 0,
                p99: 0
            }
        };
    }
    updateMetrics(logEntry) {
        this.metrics.totalRequests++;
        // Count by method
        if (logEntry.method && this.metrics.requests.hasOwnProperty(logEntry.method)) {
            this.metrics.requests[logEntry.method]++;
        }
        // Count by status code
        const statusCode = logEntry.statusCode?.toString();
        if (statusCode) {
            this.metrics.statusCodes[statusCode] = (this.metrics.statusCodes[statusCode] || 0) + 1;
        }
        // Count by route
        const route = logEntry.path || logEntry.url;
        if (route) {
            this.metrics.routes[route] = (this.metrics.routes[route] || 0) + 1;
        }
        // Count errors
        if (logEntry.statusCode >= 400) {
            this.metrics.totalErrors++;
        }
        // Update average response time
        if (logEntry.responseTime) {
            const currentAvg = this.metrics.averageResponseTime;
            const count = this.metrics.totalRequests;
            this.metrics.averageResponseTime = ((currentAvg * (count - 1)) + logEntry.responseTime) / count;
        }
        // Update client analytics
        this.updateTopClients(logEntry);
        // Update error analytics
        this.updateErrorAnalytics(logEntry);
        // Update time analytics
        this.updateTimeAnalytics(logEntry);
    }
    updateTopClients(logEntry) {
        const ip = logEntry.ip;
        if (ip) {
            if (!this.metrics.clients[ip]) {
                this.metrics.clients[ip] = {
                    requests: 0,
                    errors: 0,
                    totalResponseTime: 0,
                    lastSeen: null
                };
            }
            this.metrics.clients[ip].requests++;
            this.metrics.clients[ip].lastSeen = logEntry.timestamp;
            if (logEntry.statusCode >= 400) {
                this.metrics.clients[ip].errors++;
            }
            if (logEntry.responseTime) {
                this.metrics.clients[ip].totalResponseTime += logEntry.responseTime;
            }
        }
    }
    updateErrorAnalytics(logEntry) {
        if (logEntry.statusCode >= 400) {
            const errorType = logEntry.statusCode >= 500 ? 'server' : 'client';
            this.metrics.errors[errorType] = (this.metrics.errors[errorType] || 0) + 1;
            if (logEntry.error) {
                const errorMessage = logEntry.error.message || logEntry.error;
                this.metrics.errors[errorMessage] = (this.metrics.errors[errorMessage] || 0) + 1;
            }
        }
    }
    updateTimeAnalytics(logEntry) {
        const hour = new Date(logEntry.timestamp).getHours();
        this.metrics.timeAnalytics[hour] = (this.metrics.timeAnalytics[hour] || 0) + 1;
    }
    calculateResponseTimePercentiles() {
        const responseTimes = this.getResponseTimes();
        if (responseTimes.length === 0)
            return;
        responseTimes.sort((a, b) => a - b);
        const len = responseTimes.length;
        this.metrics.responseTimePercentiles = {
            p50: responseTimes[Math.floor(len * 0.5)],
            p90: responseTimes[Math.floor(len * 0.9)],
            p95: responseTimes[Math.floor(len * 0.95)],
            p99: responseTimes[Math.floor(len * 0.99)]
        };
    }
    getResponseTimes() {
        // This would need to be implemented based on how response times are stored
        return [];
    }
    getTopRoutes(limit = 10) {
        return Object.entries(this.metrics.routes)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([route, count]) => ({ route, count }));
    }
    getPerformanceMetrics() {
        return {
            totalRequests: this.metrics.totalRequests,
            totalErrors: this.metrics.totalErrors,
            errorRate: this.metrics.totalRequests > 0 ?
                (this.metrics.totalErrors / this.metrics.totalRequests * 100).toFixed(2) : 0,
            averageResponseTime: Math.round(this.metrics.averageResponseTime),
            responseTimePercentiles: this.metrics.responseTimePercentiles
        };
    }
    getClientAnalytics() {
        return Object.entries(this.metrics.clients)
            .sort(([, a], [, b]) => b.requests - a.requests)
            .slice(0, 10)
            .map(([ip, data]) => ({
            ip,
            requests: data.requests,
            errors: data.errors,
            errorRate: data.requests > 0 ? (data.errors / data.requests * 100).toFixed(2) : 0,
            averageResponseTime: data.requests > 0 ? Math.round(data.totalResponseTime / data.requests) : 0,
            lastSeen: data.lastSeen
        }));
    }
    getErrorAnalytics() {
        return {
            totalErrors: this.metrics.totalErrors,
            errorsByType: this.metrics.errors,
            topErrors: Object.entries(this.metrics.errors)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([error, count]) => ({ error, count }))
        };
    }
    getTimeAnalytics() {
        return {
            requestsByHour: this.metrics.timeAnalytics,
            peakHour: Object.entries(this.metrics.timeAnalytics)
                .sort(([, a], [, b]) => b - a)[0] || [0, 0]
        };
    }
    getMetrics() {
        return {
            ...this.metrics,
            uptime: Date.now() - new Date(this.metrics.startTime).getTime(),
            memoryUsage: process.memoryUsage(),
            topRoutes: this.getTopRoutes(),
            performance: this.getPerformanceMetrics(),
            clients: this.getClientAnalytics(),
            errors: this.getErrorAnalytics(),
            timeAnalytics: this.getTimeAnalytics()
        };
    }
    reset() {
        this.metrics = this.initializeMetrics();
    }
}
//# sourceMappingURL=metrics.js.map