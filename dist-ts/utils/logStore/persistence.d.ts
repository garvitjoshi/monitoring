/**
 * Persistence LogStore Module
 *
 * Handles file-based log persistence with:
 * - File rotation
 * - Compression
 * - Background flushing
 * - Load persisted logs on startup
 */
export class PersistentLogStore extends MemoryLogStore {
    logStream: import("fs").WriteStream | null;
    archiveStream: import("fs").WriteStream | null;
    flushInterval: NodeJS.Timeout | null;
    rotationInterval: NodeJS.Timeout | null;
    /**
     * Initialize file persistence
     */
    initializePersistence(): Promise<void>;
    /**
     * Load persisted logs from disk
     */
    loadPersistedLogs(): Promise<void>;
    /**
     * Start background tasks
     */
    startBackgroundTasks(): void;
    /**
     * Flush logs to disk
     */
    flushToDisk(): void;
    /**
     * Rotate log files
     */
    rotateLogFiles(): Promise<void>;
    /**
     * Export logs to different formats
     */
    exportLogs(format?: string, options?: {}): Promise<string>;
    /**
     * Get persistence statistics
     */
    getPersistenceStats(): Promise<{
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
    /**
     * Clean up old log files
     */
    cleanupOldLogFiles(): Promise<void>;
}
import { MemoryLogStore } from './memory.js';
//# sourceMappingURL=persistence.d.ts.map