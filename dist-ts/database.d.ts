export default monitoringDatabase;
declare const monitoringDatabase: MonitoringDatabase;
/**
 * MongoDB connection for monitoring
 */
export class MonitoringDatabase {
    connection: typeof mongoose | null;
    isConnected: boolean;
    connectionString: any;
    databaseName: any;
    /**
     * Connect to MongoDB for monitoring
     */
    connect(): Promise<boolean>;
    /**
     * Disconnect from MongoDB
     */
    disconnect(): Promise<void>;
    /**
     * Get connection status
     */
    getStatus(): {
        connected: boolean;
        database: any;
        host: string | undefined;
        port: number | undefined;
    };
    /**
     * Get connection for use in other parts of monitoring
     */
    getConnection(): typeof mongoose | null;
    /**
     * Check if database is available
     */
    isAvailable(): false | typeof mongoose | null;
}
import mongoose from 'mongoose';
//# sourceMappingURL=database.d.ts.map