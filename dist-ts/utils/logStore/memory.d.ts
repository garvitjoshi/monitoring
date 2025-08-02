/**
 * Memory LogStore Module
 *
 * Handles in-memory log operations with:
 * - Optimized memory management
 * - Garbage collection
 * - Memory pooling
 * - Tiered storage (memory + archive)
 */
export class MemoryLogStore extends BaseLogStore {
    constructor(options?: {});
    memoryPool: any[];
    poolSize: any;
    gcInterval: any;
    gcThreshold: any;
    /**
     * Initialize memory pool for better performance
     */
    initializeMemoryPool(): void;
    /**
     * Get an object from the memory pool
     */
    getFromPool(): any;
    /**
     * Return an object to the memory pool
     */
    returnToPool(obj: any): void;
    /**
     * Start garbage collection process
     */
    startGarbageCollection(): void;
    /**
     * Perform garbage collection
     */
    performGarbageCollection(): void;
    /**
     * Clean up old logs to free memory
     */
    cleanupOldLogs(): void;
    /**
     * Override addLog to use memory pool
     */
    addLog(logEntry: any): void;
    /**
     * Get memory statistics
     */
    getMemoryStats(): {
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
    /**
     * Optimize memory usage
     */
    optimizeMemory(): void;
}
import { BaseLogStore } from './base.js';
//# sourceMappingURL=memory.d.ts.map