/**
 * Self-contained database configuration for monitoring system
 * This makes the monitoring system completely independent
 */
import mongoose from 'mongoose';
import { getMonitoringConfig } from './config.js';
/**
 * MongoDB connection for monitoring
 */
class MonitoringDatabase {
    constructor() {
        this.connection = null;
        this.isConnected = false;
        this.connectionString = getMonitoringConfig().mongodbUrl;
        this.databaseName = getMonitoringConfig().dbName;
    }
    /**
     * Connect to MongoDB for monitoring
     */
    async connect() {
        try {
            if (!this.connectionString) {
                console.log('🍃 No MongoDB URL provided, skipping database connection');
                return false;
            }
            console.log('🍃 Connecting to MongoDB for monitoring...');
            // Parse connection string to get database name
            let dbName = this.databaseName;
            if (this.connectionString.includes('/')) {
                const urlParts = this.connectionString.split('/');
                const lastPart = urlParts[urlParts.length - 1];
                if (lastPart && !lastPart.includes('?')) {
                    dbName = lastPart;
                }
            }
            // Connect to MongoDB
            this.connection = await mongoose.connect(this.connectionString, {
                dbName: dbName,
                maxPoolSize: 10,
                serverSelectionTimeoutMS: 5000,
                socketTimeoutMS: 45000,
                bufferCommands: false
                // Removed bufferMaxEntries as it's deprecated in newer Mongoose versions
            });
            this.isConnected = true;
            console.log('✅ MongoDB connected successfully');
            console.log(`🔗 Database: ${dbName}`);
            console.log(`🌐 Host: ${this.connection.connection.host}:${this.connection.connection.port}`);
            return true;
        }
        catch (error) {
            console.warn('⚠️ MongoDB connection failed:', error.message);
            return false;
        }
    }
    /**
     * Disconnect from MongoDB
     */
    async disconnect() {
        try {
            if (this.connection) {
                await mongoose.disconnect();
                this.isConnected = false;
                console.log('✅ MongoDB disconnected');
            }
        }
        catch (error) {
            console.warn('⚠️ Error disconnecting from MongoDB:', error.message);
        }
    }
    /**
     * Get connection status
     */
    getStatus() {
        return {
            connected: this.isConnected,
            database: this.databaseName,
            host: this.connection?.connection?.host,
            port: this.connection?.connection?.port
        };
    }
    /**
     * Get connection for use in other parts of monitoring
     */
    getConnection() {
        return this.connection;
    }
    /**
     * Check if database is available
     */
    isAvailable() {
        return this.isConnected && this.connection;
    }
}
// Create and export singleton instance
const monitoringDatabase = new MonitoringDatabase();
export default monitoringDatabase;
export { MonitoringDatabase };
//# sourceMappingURL=database.js.map