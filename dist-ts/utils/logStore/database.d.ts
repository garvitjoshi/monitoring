/**
 * Database LogStore Module
 *
 * Handles MongoDB operations with:
 * - Connection pooling
 * - Indexing
 * - Aggregation queries
 * - Backup and restore
 */
export class DatabaseLogStore extends PersistentLogStore {
    client: MongoClient | null;
    db: import("mongodb").Db | null;
    collection: import("mongodb").Collection<import("bson").Document> | null;
    connectionString: string;
    databaseName: string;
    collectionName: string;
    /**
     * Initialize database connection
     */
    initializeDatabase(): Promise<void>;
    /**
     * Create database indexes for better performance
     */
    createIndexes(): Promise<void>;
    /**
     * Load logs from database
     */
    loadFromDatabase(): Promise<void>;
    /**
     * Override addLog to include database storage
     */
    addLog(logEntry: any): Promise<void>;
    /**
     * Get logs from database with advanced filtering
     */
    getLogsFromDatabase(options?: {}): Promise<{
        logs: never[];
        total: number;
        offset?: never;
        limit?: never;
        hasMore?: never;
        error?: never;
    } | {
        logs: import("mongodb").WithId<import("bson").Document>[];
        total: number;
        offset: any;
        limit: any;
        hasMore: boolean;
        error?: never;
    } | {
        logs: never[];
        total: number;
        error: any;
        offset?: never;
        limit?: never;
        hasMore?: never;
    }>;
    /**
     * Get aggregated metrics from database
     */
    getAggregatedMetrics(): Promise<{
        totalLogs?: never;
        avgResponseTime?: never;
        minResponseTime?: never;
        maxResponseTime?: never;
        errorRate?: never;
        successRate?: never;
    } | {
        totalLogs: any;
        avgResponseTime: any;
        minResponseTime: any;
        maxResponseTime: any;
        errorRate: number;
        successRate: number;
    }>;
    /**
     * Get database statistics
     */
    getDatabaseStats(): Promise<{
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
    /**
     * Backup database
     */
    backupDatabase(backupPath: any): Promise<{
        timestamp: string;
        database: string;
        collection: string;
        count: number;
        logs: import("mongodb").WithId<import("bson").Document>[];
    }>;
    /**
     * Restore database from backup
     */
    restoreDatabase(backupPath: any): Promise<any>;
}
import { PersistentLogStore } from './persistence.js';
import { MongoClient } from 'mongodb';
//# sourceMappingURL=database.d.ts.map