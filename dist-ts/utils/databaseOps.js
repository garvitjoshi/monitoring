/**
 * Database operations for monitoring system
 */
import { standardizeLogEntry, convertToDatabase, convertFromDatabase } from './logSchema.js';
export class DatabaseOperations {
    constructor(mongoClient, mongoDB, mongoCollection) {
        this.mongoClient = mongoClient;
        this.mongoDB = mongoDB;
        this.mongoCollection = mongoCollection;
    }
    async initializeDatabase(databaseConfig) {
        if (!databaseConfig || databaseConfig.type !== 'mongodb') {
            return false;
        }
        try {
            console.log('🗄️ Initializing MongoDB for monitoring...');
            // MongoDB is already connected via monitoringDatabase
            this.mongoCollection = this.mongoDB.collection('monitoring_logs');
            // Create indexes for better performance
            await this.mongoCollection.createIndex({ timestamp: -1 });
            await this.mongoCollection.createIndex({ level: 1 });
            await this.mongoCollection.createIndex({ statusCode: 1 });
            await this.mongoCollection.createIndex({ path: 1 });
            await this.mongoCollection.createIndex({ instanceId: 1 });
            console.log('✅ MongoDB monitoring collection initialized');
            return true;
        }
        catch (error) {
            console.error('❌ Failed to initialize MongoDB:', error);
            return false;
        }
    }
    async saveLogToDatabase(logEntry) {
        if (!this.mongoCollection)
            return false;
        try {
            const standardizedEntry = standardizeLogEntry(logEntry);
            const mongoEntry = convertToDatabase(standardizedEntry, 'mongodb');
            await this.mongoCollection.insertOne(mongoEntry);
            return true;
        }
        catch (error) {
            console.error('❌ Failed to save log to MongoDB:', error);
            return false;
        }
    }
    async getLogsFromDatabase(options = {}) {
        if (!this.mongoCollection) {
            return { logs: [], total: 0, source: 'memory' };
        }
        try {
            const { limit = 50, offset = 0, level, method, status, search, startDate, endDate, route, instanceId, sortBy = 'timestamp', sortOrder = 'desc' } = options;
            // Build MongoDB query
            const query = {};
            if (level)
                query.level = level;
            if (method)
                query.method = method;
            if (status)
                query.statusCode = { $regex: `^${status}`, $options: 'i' };
            if (route)
                query.path = { $regex: route, $options: 'i' };
            if (instanceId)
                query.instanceId = instanceId;
            if (startDate || endDate) {
                query.timestamp = {};
                if (startDate)
                    query.timestamp.$gte = new Date(startDate);
                if (endDate)
                    query.timestamp.$lte = new Date(endDate);
            }
            if (search) {
                query.$or = [
                    { url: { $regex: search, $options: 'i' } },
                    { path: { $regex: search, $options: 'i' } },
                    { ip: { $regex: search, $options: 'i' } },
                    { userAgent: { $regex: search, $options: 'i' } }
                ];
            }
            // Build sort object
            const sort = {};
            sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
            // Execute query
            const cursor = this.mongoCollection
                .find(query)
                .sort(sort)
                .skip(offset)
                .limit(limit);
            const logs = await cursor.toArray();
            const total = await this.mongoCollection.countDocuments(query);
            // Convert back to standard format
            const standardizedLogs = logs.map(log => convertFromDatabase(log, 'mongodb'));
            return {
                logs: standardizedLogs,
                total,
                offset,
                limit,
                hasMore: offset + limit < total,
                source: 'mongodb'
            };
        }
        catch (error) {
            console.error('❌ Failed to fetch logs from MongoDB:', error);
            return { logs: [], total: 0, source: 'error' };
        }
    }
    async getDatabaseStatus() {
        if (!this.mongoCollection) {
            return { connected: false, database: null };
        }
        try {
            const stats = await this.mongoCollection.stats();
            return {
                connected: true,
                database: this.mongoDB.databaseName,
                collection: this.mongoCollection.collectionName,
                documents: stats.count,
                size: stats.size,
                avgObjSize: stats.avgObjSize,
                indexes: stats.nindexes
            };
        }
        catch (error) {
            return { connected: false, error: error.message };
        }
    }
    async cleanupOldLogs(retentionDays = 7) {
        if (!this.mongoCollection)
            return;
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
            const result = await this.mongoCollection.deleteMany({
                timestamp: { $lt: cutoffDate }
            });
            console.log(`🗑️ Cleaned up ${result.deletedCount} old logs from MongoDB`);
        }
        catch (error) {
            console.error('❌ Failed to cleanup old logs:', error);
        }
    }
    async exportLogsFromDatabase(format = 'json', options = {}) {
        if (!this.mongoCollection) {
            throw new Error('Database not available');
        }
        try {
            const { startDate, endDate, level, limit = 10000 } = options;
            const query = {};
            if (startDate || endDate) {
                query.timestamp = {};
                if (startDate)
                    query.timestamp.$gte = new Date(startDate);
                if (endDate)
                    query.timestamp.$lte = new Date(endDate);
            }
            if (level)
                query.level = level;
            const logs = await this.mongoCollection
                .find(query)
                .sort({ timestamp: -1 })
                .limit(limit)
                .toArray();
            const standardizedLogs = logs.map(log => convertFromDatabase(log, 'mongodb'));
            if (format === 'json') {
                return JSON.stringify(standardizedLogs, null, 2);
            }
            else if (format === 'csv') {
                return this.convertToCsv(standardizedLogs);
            }
            throw new Error(`Unsupported format: ${format}`);
        }
        catch (error) {
            console.error('❌ Failed to export logs from database:', error);
            throw error;
        }
    }
    convertToCsv(logs) {
        if (logs.length === 0)
            return '';
        const headers = ['timestamp', 'method', 'url', 'statusCode', 'responseTime', 'ip', 'userAgent'];
        const csvRows = [headers.join(',')];
        logs.forEach(log => {
            const row = headers.map(header => {
                const value = log[header] || '';
                return `"${String(value).replace(/"/g, '""')}"`;
            });
            csvRows.push(row.join(','));
        });
        return csvRows.join('\n');
    }
}
//# sourceMappingURL=databaseOps.js.map