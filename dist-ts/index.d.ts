export { LogStore } from "./utils/logStore/index.js";
export { DistributedMonitoringCluster } from "./solutions/distributedSetup.js";
export { monitoringMiddleware } from "./middleware/index.js";
export { default as consoleCapture } from "./utils/consoleCapture.js";
export default MonitoringService;
/**
 * Smart Enterprise Monitoring Service
 * Auto-detects configuration level from environment variables:
 * - Level 3: MongoDB + Redis (Enterprise Scale)
 * - Level 2: File Persistence
 * - Level 1: In-Memory (Fallback)
 */
export class MonitoringService {
    /**
     * Static method to integrate monitoring into an Express app
     */
    static integrate(app: any, options?: {}): Promise<MonitoringService>;
    constructor(options?: {});
    config: {
        basePath: any;
        autoBuilt: any;
        logStore: any;
        cluster: any;
        adminAuth: any;
        redisPrefix: any;
        projectName: any;
        verbose: any;
    };
    router: any;
    logStore: LogStore | null;
    cluster: DistributedMonitoringCluster | null;
    level: string;
    isDevelopment: boolean;
    startTime: string;
    instanceId: any;
    /**
     * Smart configuration detection and setup
     */
    initialize(): Promise<void>;
    /**
     * Detect the appropriate configuration level based on environment
     */
    detectConfigurationLevel(): Promise<"level3" | "level2" | "level1">;
    /**
     * Setup monitoring based on detected level
     */
    setupByLevel(level: any): Promise<void>;
    /**
     * Enterprise setup with MongoDB and Redis
     */
    setupLevel3Enterprise(): Promise<void>;
    /**
     * File-based persistence setup
     */
    setupLevel2Persistence(): Promise<void>;
    /**
     * In-memory setup (fallback)
     */
    setupLevel1Memory(): Promise<void>;
    /**
     * Log server events (startup, shutdown, etc.)
     */
    logServerEvent(eventType: any): Promise<void>;
    /**
     * Check if we can write files for persistence
     */
    canWriteFiles(): Promise<boolean>;
    /**
     * Get human-readable configuration description
     */
    getConfigDescription(level: any): any;
    /**
     * Setup monitoring routes
     */
    setupRoutes(): Promise<void>;
    /**
     * Ensure React dashboard is built
     */
    ensureReactBuild(): void;
    /**
     * Get monitoring middleware
     */
    getMiddleware(): (req: any, res: any, next: any) => any;
    /**
     * Get monitoring router
     */
    getRouter(): any;
    /**
     * Get monitoring status
     */
    getStatus(): {
        level: string;
        instanceId: any;
        startTime: string;
        config: {
            basePath: any;
            autoBuilt: any;
            logStore: any;
            cluster: any;
            adminAuth: any;
            redisPrefix: any;
            projectName: any;
            verbose: any;
        };
        logStore: string;
        cluster: string;
    };
    /**
     * Get health information
     */
    healthInfo(): {
        level: string;
        instanceId: any;
        startTime: string;
        config: {
            basePath: any;
            autoBuilt: any;
            logStore: any;
            cluster: any;
            adminAuth: any;
            redisPrefix: any;
            projectName: any;
            verbose: any;
        };
        logStore: string;
        cluster: string;
        status: string;
        timestamp: string;
        uptime: number;
    };
    /**
     * Log server start with port information
     */
    logServerStart(port: any): void;
    /**
     * Log error with context
     */
    logError(errorLog: any): void;
    /**
     * Log with level and data
     */
    log(level: any, data: any): void;
}
export { tryCatch, withErrorHandling, withRequestErrorHandling, withMethodErrorHandling, createContext, ErrorTypes, EnhancedError } from "./utils/tryCatch.js";
//# sourceMappingURL=index.d.ts.map