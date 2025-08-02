export class DatabaseOperations {
    constructor(mongoClient: any, mongoDB: any, mongoCollection: any);
    mongoClient: any;
    mongoDB: any;
    mongoCollection: any;
    initializeDatabase(databaseConfig: any): Promise<boolean>;
    saveLogToDatabase(logEntry: any): Promise<boolean>;
    getLogsFromDatabase(options?: {}): Promise<{
        logs: never[];
        total: number;
        source: string;
        offset?: never;
        limit?: never;
        hasMore?: never;
    } | {
        logs: any;
        total: any;
        offset: any;
        limit: any;
        hasMore: boolean;
        source: string;
    }>;
    getDatabaseStatus(): Promise<{
        connected: boolean;
        database: null;
        collection?: never;
        documents?: never;
        size?: never;
        avgObjSize?: never;
        indexes?: never;
        error?: never;
    } | {
        connected: boolean;
        database: any;
        collection: any;
        documents: any;
        size: any;
        avgObjSize: any;
        indexes: any;
        error?: never;
    } | {
        connected: boolean;
        error: any;
        database?: never;
        collection?: never;
        documents?: never;
        size?: never;
        avgObjSize?: never;
        indexes?: never;
    }>;
    cleanupOldLogs(retentionDays?: number): Promise<void>;
    exportLogsFromDatabase(format?: string, options?: {}): Promise<string>;
    convertToCsv(logs: any): string;
}
//# sourceMappingURL=databaseOps.d.ts.map