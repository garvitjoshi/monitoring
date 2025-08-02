import EventEmitter from 'events';
import fs from 'fs/promises';
import path from 'path';
import { createWriteStream } from 'fs';
import { standardizeLogEntry, convertToDatabase, convertFromDatabase } from './logSchema.js';
/**
 * Enhanced LogStore with persistence, configurable limits, and distributed support
 */
export class PersistentLogStore extends EventEmitter {
    constructor(options = {}) {
        super();
        // Configuration with defaults
        this.config = {
            // Memory settings
            maxMemoryLogs: options.maxMemoryLogs || 1000,
            maxArchiveLogs: options.maxArchiveLogs || 10000,
            // Persistence settings
            enablePersistence: options.enablePersistence ?? true,
            persistenceDir: options.persistenceDir || './logs/monitoring',
            flushInterval: options.flushInterval || 30000, // 30 seconds
            // Distributed settings
            enableDistributed: options.enableDistributed ?? false,
            redisUrl: options.redisUrl,
            instanceId: options.instanceId || `instance-${Math.random().toString(36).substr(2, 9)}`,
            // Performance settings
            enableCompression: options.enableCompression ?? false,
            enableSampling: options.enableSampling ?? false,
            samplingRate: options.samplingRate || 0.1, // 10% sampling for high traffic
            // Database settings
            database: options.database, // { type: 'mongodb', url: 'mongodb://localhost:27017', database: 'monitoring' }
            ...options
        };
        // In-memory storage (hot data)
        this.memoryLogs = [];
        this.archivedLogs = [];
        this.metrics = this.initializeMetrics();
        // File handles and streams
        this.logStream = null;
        this.archiveStream = null;
        // Distributed storage (if enabled)
        this.redisClient = null;
        // MongoDB client and collection
        this.mongoClient = null;
        this.mongoDB = null;
        this.mongoCollection = null;
        // Initialize based on configuration
        this.initialize();
    }
    async initialize() {
        try {
            if (this.config.enablePersistence) {
                await this.initializePersistence();
            }
            if (this.config.enableDistributed) {
                await this.initializeDistributed();
            }
            // Initialize database if configured
            if (this.config.database) {
                await this.initializeDatabase();
            }
            // Start background tasks
            this.startBackgroundTasks();
            console.log(`🚀 Enhanced LogStore initialized:
        📋 Memory: ${this.config.maxMemoryLogs} logs
        💾 Archive: ${this.config.maxArchiveLogs} logs  
        🔄 Persistence: ${this.config.enablePersistence ? 'ON' : 'OFF'}
        🌐 Distributed: ${this.config.enableDistributed ? 'ON' : 'OFF'}
        🗄️ Database: ${this.config.database ? this.config.database.type.toUpperCase() : 'OFF'}
        📊 Sampling: ${this.config.enableSampling ? `${this.config.samplingRate * 100}%` : 'OFF'}`);
        }
        catch (error) {
            console.error('❌ Failed to initialize Enhanced LogStore:', error);
            // Fallback to memory-only mode
            this.config.enablePersistence = false;
            this.config.enableDistributed = false;
            this.config.database = null;
        }
    }
    async initializePersistence() {
        // Create directories
        await fs.mkdir(this.config.persistenceDir, { recursive: true });
        // Setup log files
        const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
        const archiveFile = path.join(this.config.persistenceDir, 'monitoring-archive.jsonl');
        this.logStream = createWriteStream(logFile, { flags: 'a' });
        this.archiveStream = createWriteStream(archiveFile, { flags: 'a' });
        // Load existing logs on startup
        await this.loadPersistedLogs();
    }
    async initializeDistributed() {
        if (!this.config.redisUrl) {
            throw new Error('Redis URL required for distributed mode');
        }
        try {
            // Dynamic import for optional dependency
            const { createClient } = await import('redis');
            this.redisClient = createClient({ url: this.config.redisUrl });
            await this.redisClient.connect();
            // Subscribe to distributed events
            const subscriber = this.redisClient.duplicate();
            await subscriber.connect();
            await subscriber.subscribe('monitoring:logs', (message) => {
                const logEntry = JSON.parse(message);
                if (logEntry.instanceId !== this.config.instanceId) {
                    this.emit('distributedLog', logEntry);
                }
            });
        }
        catch (error) {
            console.warn('⚠️ Redis not available, falling back to single instance mode:', error.message);
            this.config.enableDistributed = false;
        }
    }
    async initializeDatabase() {
        if (!this.config.database)
            return;
        try {
            const { type, url, database: dbName } = this.config.database;
            if (type === 'mongodb') {
                const { MongoClient } = await import('mongodb');
                console.log('🍃 Connecting to MongoDB for monitoring...');
                this.mongoClient = new MongoClient(url);
                await this.mongoClient.connect();
                this.mongoDB = this.mongoClient.db(dbName);
                this.mongoCollection = this.mongoDB.collection('logs');
                // Create indexes for performance
                await this.mongoCollection.createIndex({ timestamp: -1 });
                await this.mongoCollection.createIndex({ instanceId: 1, timestamp: -1 });
                await this.mongoCollection.createIndex({ method: 1, statusCode: 1 });
                await this.mongoCollection.createIndex({ url: 1 });
                // Create TTL index for automatic cleanup (30 days)
                await this.mongoCollection.createIndex({ timestamp: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
                console.log(`✅ MongoDB monitoring persistence initialized: ${dbName}`);
                // Load recent logs from MongoDB on startup
                await this.loadFromMongoDB();
            }
            else {
                console.warn(`⚠️ Unsupported database type: ${type}`);
            }
        }
        catch (error) {
            console.error('❌ Database initialization failed:', error.message);
            this.config.database = null;
        }
    }
    async loadPersistedLogs() {
        try {
            const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            const data = await fs.readFile(logFile, 'utf-8');
            const lines = data.trim().split('\n').filter(line => line);
            this.memoryLogs = lines
                .slice(-this.config.maxMemoryLogs) // Get last N logs
                .map(line => JSON.parse(line))
                .reverse(); // Most recent first
            console.log(`📂 Loaded ${this.memoryLogs.length} persisted logs`);
            // Rebuild metrics from loaded logs
            this.rebuildMetrics();
        }
        catch (error) {
            console.log('📝 No existing logs found, starting fresh');
        }
    }
    async loadFromMongoDB() {
        if (!this.mongoCollection)
            return;
        try {
            // First, check if there are any logs in the database
            const totalLogs = await this.mongoCollection.countDocuments({});
            console.log(`📊 MongoDB contains ${totalLogs} total logs`);
            if (totalLogs === 0) {
                console.log('📝 No logs found in MongoDB, starting fresh');
                return;
            }
            // Load recent logs to rebuild in-memory state
            // Load from all instances (don't filter by instanceId since it changes on restart)
            // Try both new format (timestamp as Date) and old format (_timestamp as Date)
            let recentLogs = await this.mongoCollection
                .find({})
                .sort({ timestamp: -1 })
                .limit(this.config.maxMemoryLogs)
                .toArray();
            // If no logs found with new format, try old format
            if (recentLogs.length === 0) {
                console.log('🔄 Trying alternative timestamp format...');
                recentLogs = await this.mongoCollection
                    .find({})
                    .sort({ _timestamp: -1 })
                    .limit(this.config.maxMemoryLogs)
                    .toArray();
            }
            // Convert back to standardized format and add to memory
            this.memoryLogs = recentLogs.map(log => {
                const { _id, ...logWithoutId } = log; // Remove MongoDB _id field
                // Standardize timestamp to ISO string format
                let timestampString;
                if (log.timestamp instanceof Date) {
                    // MongoDB Date object: convert to ISO string
                    timestampString = log.timestamp.toISOString();
                }
                else if (typeof log.timestamp === 'string') {
                    // Already a string
                    timestampString = log.timestamp;
                }
                else {
                    // Fallback for malformed timestamps
                    timestampString = new Date().toISOString();
                    console.warn('⚠️ Found malformed timestamp in log, using current time as fallback');
                }
                // Clean up any legacy duplicate fields that might still exist
                const cleanLog = { ...logWithoutId };
                delete cleanLog.originalTimestamp;
                delete cleanLog._timestamp;
                delete cleanLog.createdAt;
                delete cleanLog.created_at;
                delete cleanLog.instance_id;
                delete cleanLog.instanceID;
                delete cleanLog.instance;
                // Set the standardized timestamp
                cleanLog.timestamp = timestampString;
                // Convert from database format to standardized format
                return convertFromDatabase(cleanLog, 'mongodb');
            }).reverse();
            // Rebuild metrics from loaded logs
            this.rebuildMetrics();
            console.log(`📂 Loaded ${this.memoryLogs.length} logs from MongoDB`);
        }
        catch (error) {
            console.error('❌ Failed to load logs from MongoDB:', error.message);
        }
    }
    addLog(logEntry) {
        // Apply sampling for high-traffic scenarios
        if (this.config.enableSampling && Math.random() > this.config.samplingRate) {
            // Log sampling activity occasionally (1% of skipped logs to avoid spam)
            if (Math.random() < 0.01) {
                console.log(`📊 [Sampling] Skipped log: ${logEntry.method} ${logEntry.url} (${(this.config.samplingRate * 100).toFixed(0)}% sampling active)`);
            }
            return; // Skip this log
        }
        // Add instance information for distributed setups
        const enhancedLogEntry = {
            ...logEntry,
            instanceId: this.config.instanceId,
            persistent: this.config.enablePersistence
        };
        // Add to memory (hot storage)
        this.memoryLogs.unshift(enhancedLogEntry);
        // Maintain memory limits with tiered storage
        if (this.memoryLogs.length > this.config.maxMemoryLogs) {
            const oldLog = this.memoryLogs.pop();
            // Move to archive instead of discarding
            this.archivedLogs.unshift(oldLog);
            if (this.archivedLogs.length > this.config.maxArchiveLogs) {
                this.archivedLogs.pop();
            }
        }
        // Update metrics
        this.updateMetrics(enhancedLogEntry);
        // Persist if enabled
        if (this.config.enablePersistence && this.logStream) {
            this.logStream.write(JSON.stringify(enhancedLogEntry) + '\n');
        }
        // Persist to MongoDB if available
        if (this.mongoCollection) {
            // Async save to not block main thread
            setImmediate(async () => {
                try {
                    // Standardize and convert to MongoDB format
                    const standardizedEntry = standardizeLogEntry(enhancedLogEntry);
                    const mongoEntry = convertToDatabase(standardizedEntry, 'mongodb');
                    // MongoDB optimization: Use Date object for timestamp (better sorting/indexing)
                    mongoEntry.timestamp = new Date(mongoEntry.timestamp);
                    // Remove any potential duplicate fields to prevent schema bloat
                    delete mongoEntry.originalTimestamp;
                    delete mongoEntry._timestamp;
                    delete mongoEntry.createdAt;
                    delete mongoEntry.created_at;
                    delete mongoEntry.instance_id;
                    delete mongoEntry.instanceID;
                    delete mongoEntry.instance;
                    await this.mongoCollection.insertOne(mongoEntry);
                    // Only log successful saves in debug mode to reduce console spam
                    if (process.env.MONITORING_VERBOSE === 'true') {
                        console.log(`📝 [MongoDB] Saved: ${standardizedEntry.method} ${standardizedEntry.path} - ${standardizedEntry.statusCode}`);
                    }
                }
                catch (error) {
                    console.error('❌ MongoDB save failed:', error.message);
                }
            });
        }
        // Distribute if enabled
        if (this.config.enableDistributed && this.redisClient) {
            this.redisClient.publish('monitoring:logs', JSON.stringify(enhancedLogEntry));
        }
        // Emit for real-time updates
        this.emit('newLog', enhancedLogEntry);
    }
    // Get sampling statistics
    getSamplingStats() {
        if (!this.config.enableSampling) {
            return {
                enabled: false,
                message: 'Sampling is disabled'
            };
        }
        return {
            enabled: true,
            rate: this.config.samplingRate,
            percentage: `${(this.config.samplingRate * 100).toFixed(0)}%`,
            description: `Capturing ${(this.config.samplingRate * 100).toFixed(0)}% of all logs`,
            skipped: `Skipping ${((1 - this.config.samplingRate) * 100).toFixed(0)}% of logs`
        };
    }
    getLogs(options = {}) {
        const { limit = 50, offset = 0, level, method, status, search, startDate, endDate, route, includeArchived = false, sortBy = 'timestamp', sortOrder = 'desc' } = options;
        // Combine memory and archived logs if requested
        let allLogs = [...this.memoryLogs];
        if (includeArchived) {
            allLogs = [...this.memoryLogs, ...this.archivedLogs];
        }
        // Apply filters (same as before)
        let filteredLogs = [...allLogs];
        if (level) {
            filteredLogs = filteredLogs.filter(log => log.level === level);
        }
        if (method) {
            filteredLogs = filteredLogs.filter(log => log.method === method.toUpperCase());
        }
        if (status) {
            filteredLogs = filteredLogs.filter(log => log.statusCode?.toString().startsWith(status));
        }
        if (search) {
            const searchLower = search.toLowerCase();
            filteredLogs = filteredLogs.filter(log => log.url?.toLowerCase().includes(searchLower) ||
                log.path?.toLowerCase().includes(searchLower) ||
                log.userAgent?.toLowerCase().includes(searchLower) ||
                log.ip?.includes(search) ||
                log.id?.includes(search) ||
                (typeof log.requestBody === 'string' && log.requestBody.toLowerCase().includes(searchLower)) ||
                (typeof log.responseBody === 'string' && log.responseBody.toLowerCase().includes(searchLower)) ||
                (typeof log.body === 'string' && log.body.toLowerCase().includes(searchLower)) ||
                (typeof log.data === 'string' && log.data.toLowerCase().includes(searchLower)));
        }
        if (route) {
            filteredLogs = filteredLogs.filter(log => log.path === route || log.url === route || log.route === route);
        }
        if (startDate) {
            const start = new Date(startDate);
            filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= start);
        }
        if (endDate) {
            const end = new Date(endDate);
            filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= end);
        }
        // Sorting
        filteredLogs.sort((a, b) => {
            const aValue = a[sortBy];
            const bValue = b[sortBy];
            if (sortOrder === 'desc') {
                return bValue > aValue ? 1 : -1;
            }
            else {
                return aValue > bValue ? 1 : -1;
            }
        });
        // Pagination
        const paginatedLogs = filteredLogs.slice(offset, offset + limit);
        return {
            logs: paginatedLogs,
            total: filteredLogs.length,
            memoryCount: this.memoryLogs.length,
            archiveCount: this.archivedLogs.length,
            hasMore: offset + limit < filteredLogs.length
        };
    }
    async getLogsFromMongoDB(options = {}) {
        if (!this.mongoCollection) {
            // Fallback to memory logs if MongoDB is not available
            return this.getLogs(options);
        }
        try {
            const { limit = 50, offset = 0, level, method, status, search, startDate, endDate, route, instanceId, sortBy = 'timestamp', sortOrder = 'desc' } = options;
            // Build MongoDB query
            const query = {};
            if (level) {
                query.level = level;
            }
            if (method) {
                query.method = method.toUpperCase();
            }
            if (status) {
                query.statusCode = { $regex: `^${status}` };
            }
            if (search) {
                const searchRegex = { $regex: search, $options: 'i' };
                query.$or = [
                    { url: searchRegex },
                    { path: searchRegex },
                    { userAgent: searchRegex },
                    { ip: searchRegex },
                    { id: searchRegex },
                    { requestBody: searchRegex },
                    { responseBody: searchRegex },
                    { body: searchRegex },
                    { data: searchRegex }
                ];
            }
            if (startDate || endDate) {
                query.timestamp = {};
                if (startDate) {
                    query.timestamp.$gte = new Date(startDate);
                }
                if (endDate) {
                    query.timestamp.$lte = new Date(endDate);
                }
            }
            if (instanceId) {
                query.instanceId = instanceId;
            }
            if (route) {
                query.$or = query.$or || [];
                query.$or.push({ path: route }, { url: route }, { route: route });
            }
            // Build sort object
            const sort = {};
            sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
            // Execute query
            const logs = await this.mongoCollection
                .find(query)
                .sort(sort)
                .skip(offset)
                .limit(limit)
                .toArray();
            // Get total count
            const total = await this.mongoCollection.countDocuments(query);
            // Convert MongoDB documents back to standardized format
            const convertedLogs = logs.map(log => {
                const { _id, ...logWithoutId } = log;
                // Convert Date objects back to ISO strings
                if (log.timestamp instanceof Date) {
                    logWithoutId.timestamp = log.timestamp.toISOString();
                }
                // Convert from database format to standardized format
                return convertFromDatabase(logWithoutId, 'mongodb');
            });
            return {
                logs: convertedLogs,
                total,
                source: 'mongodb',
                hasMore: offset + limit < total
            };
        }
        catch (error) {
            console.error('❌ MongoDB query failed:', error.message);
            // Fallback to memory logs
            return this.getLogs(options);
        }
    }
    async getDatabaseStatus() {
        if (!this.mongoCollection) {
            return { connected: false, message: 'MongoDB not configured' };
        }
        try {
            const totalLogs = await this.mongoCollection.countDocuments({});
            const recentLogs = await this.mongoCollection
                .find({})
                .sort({ timestamp: -1 })
                .limit(1)
                .toArray();
            return {
                connected: true,
                totalLogs,
                lastLog: recentLogs[0] ? {
                    timestamp: recentLogs[0].timestamp,
                    method: recentLogs[0].method,
                    url: recentLogs[0].url
                } : null,
                collection: this.mongoCollection.collectionName,
                database: this.mongoDB.databaseName
            };
        }
        catch (error) {
            return {
                connected: false,
                error: error.message
            };
        }
    }
    getMetrics() {
        return {
            ...this.metrics,
            uptime: Date.now() - new Date(this.metrics.startTime).getTime(),
            memoryUsage: process.memoryUsage(),
            storage: {
                memoryLogs: this.memoryLogs.length,
                archivedLogs: this.archivedLogs.length,
                totalCapacity: this.config.maxMemoryLogs + this.config.maxArchiveLogs,
                persistenceEnabled: this.config.enablePersistence,
                distributedEnabled: this.config.enableDistributed,
                databaseEnabled: !!this.config.database
            },
            topRoutes: this.getTopRoutes(),
            errorRate: this.metrics.totalRequests > 0 ?
                (this.metrics.totalErrors / this.metrics.totalRequests * 100).toFixed(2) : 0,
            // Enhanced analytics
            performance: this.getPerformanceMetrics(),
            clients: this.getClientAnalytics(),
            errors: this.getErrorAnalytics(),
            timeAnalytics: this.getTimeAnalytics(),
            // System health
            systemHealth: {
                memoryUsage: process.memoryUsage(),
                cpuUsage: process.cpuUsage(),
                uptime: process.uptime(),
                nodeVersion: process.version,
                platform: process.platform,
                arch: process.arch
            },
            // Business metrics
            businessMetrics: {
                totalRequests: this.metrics.totalRequests,
                totalErrors: this.metrics.totalErrors,
                totalSuccess: this.metrics.totalSuccess,
                totalWarnings: this.metrics.totalWarnings,
                errorRate: this.metrics.totalRequests > 0 ? (this.metrics.totalErrors / this.metrics.totalRequests * 100) : 0,
                successRate: this.metrics.totalRequests > 0 ? (this.metrics.totalSuccess / this.metrics.totalRequests * 100) : 0,
                averageResponseTime: this.metrics.averageResponseTime,
                throughput: this.metrics.totalRequests / (Date.now() - new Date(this.metrics.startTime).getTime()) * 1000
            },
            // Sampling information
            sampling: this.getSamplingStats()
        };
    }
    async exportLogs(format = 'json', options = {}) {
        const logs = this.getLogs({
            limit: options.limit || 10000,
            includeArchived: options.includeArchived ?? true
        });
        if (format === 'json') {
            return JSON.stringify(logs, null, 2);
        }
        else if (format === 'csv') {
            const headers = ['timestamp', 'method', 'url', 'statusCode', 'responseTime', 'ip', 'userAgent', 'instanceId'];
            const csvRows = [headers.join(',')];
            logs.logs.forEach(log => {
                const row = headers.map(header => {
                    const value = log[header];
                    if (typeof value === 'string' && value.includes(',')) {
                        return `"${value.replace(/"/g, '""')}"`;
                    }
                    return value || '';
                });
                csvRows.push(row.join(','));
            });
            return csvRows.join('\n');
        }
        throw new Error(`Unsupported export format: ${format}`);
    }
    async clearLogs(options = {}) {
        const { clearPersisted = false, clearArchived = true } = options;
        this.memoryLogs = [];
        if (clearArchived) {
            this.archivedLogs = [];
        }
        if (clearPersisted && this.config.enablePersistence) {
            const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            await fs.writeFile(logFile, '');
        }
        if (this.config.database && this.mongoCollection) {
            await this.mongoCollection.deleteMany({ instanceId: this.config.instanceId });
        }
        this.metrics = this.initializeMetrics();
        this.emit('logsCleared');
    }
    // Background maintenance tasks
    startBackgroundTasks() {
        // Periodic flush to disk
        if (this.config.enablePersistence) {
            setInterval(() => {
                if (this.logStream && typeof this.logStream.flush === 'function') {
                    this.logStream.flush();
                }
            }, this.config.flushInterval);
        }
        // Log rotation (daily)
        if (this.config.enablePersistence) {
            setInterval(async () => {
                await this.rotateLogFiles();
            }, 24 * 60 * 60 * 1000); // 24 hours
        }
        // Cleanup old archived logs
        setInterval(() => {
            this.cleanupOldLogs();
        }, 60 * 60 * 1000); // 1 hour
    }
    async rotateLogFiles() {
        try {
            const today = new Date().toISOString().split('T')[0];
            const currentLogFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            const rotatedLogFile = path.join(this.config.persistenceDir, `monitoring-${today}.jsonl`);
            // Close current stream
            if (this.logStream) {
                this.logStream.end();
            }
            // Rotate file
            await fs.rename(currentLogFile, rotatedLogFile);
            // Create new stream
            this.logStream = createWriteStream(currentLogFile, { flags: 'a' });
            console.log(`🔄 Log file rotated: ${rotatedLogFile}`);
        }
        catch (error) {
            console.error('❌ Failed to rotate log files:', error);
        }
    }
    cleanupOldLogs() {
        // Remove very old logs from archive based on age or count
        const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
        const cutoffTime = Date.now() - maxAge;
        this.archivedLogs = this.archivedLogs.filter(log => {
            return new Date(log.timestamp).getTime() > cutoffTime;
        });
    }
    // Helper methods
    initializeMetrics() {
        return {
            // Basic metrics
            totalRequests: 0,
            totalErrors: 0,
            totalWarnings: 0,
            totalSuccess: 0,
            // Performance metrics
            averageResponseTime: 0,
            minResponseTime: Infinity,
            maxResponseTime: 0,
            responseTimePercentiles: {
                p50: 0,
                p90: 0,
                p95: 0,
                p99: 0
            },
            // Request metrics
            requests: {
                GET: 0, POST: 0, PUT: 0, DELETE: 0, PATCH: 0, OPTIONS: 0, HEAD: 0
            },
            // Status codes
            statusCodes: {},
            statusCodeGroups: {
                '2xx': 0,
                '3xx': 0,
                '4xx': 0,
                '5xx': 0
            },
            // Route analytics
            routes: {},
            routePerformance: {},
            // Client analytics
            userAgents: {},
            ipAddresses: {},
            topClients: [],
            // Error analytics
            errorTypes: {},
            errorMessages: {},
            errorRoutes: {},
            // Time-based analytics
            requestsPerMinute: {},
            requestsPerHour: {},
            peakHours: [],
            // System metrics
            memoryUsage: process.memoryUsage(),
            cpuUsage: process.cpuUsage(),
            // Database metrics
            databaseOperations: {
                reads: 0,
                writes: 0,
                errors: 0
            },
            // Cache metrics
            cacheHits: 0,
            cacheMisses: 0,
            cacheHitRate: 0,
            // Security metrics
            securityEvents: {
                suspiciousIPs: [],
                rateLimitViolations: 0,
                authenticationFailures: 0
            },
            // Business metrics
            businessMetrics: {
                activeUsers: 0,
                sessionDuration: 0,
                conversionRate: 0
            },
            startTime: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
    }
    updateMetrics(logEntry) {
        // Basic metrics
        this.metrics.totalRequests++;
        this.metrics.lastUpdated = new Date().toISOString();
        // Request method tracking
        if (logEntry.method && this.metrics.requests.hasOwnProperty(logEntry.method)) {
            this.metrics.requests[logEntry.method]++;
        }
        // Status code tracking
        const statusCode = logEntry.statusCode?.toString();
        if (statusCode) {
            this.metrics.statusCodes[statusCode] = (this.metrics.statusCodes[statusCode] || 0) + 1;
            // Group status codes
            const statusGroup = Math.floor(logEntry.statusCode / 100) + 'xx';
            if (this.metrics.statusCodeGroups[statusGroup] !== undefined) {
                this.metrics.statusCodeGroups[statusGroup]++;
            }
        }
        // Route tracking
        const route = logEntry.path || logEntry.url;
        if (route) {
            this.metrics.routes[route] = (this.metrics.routes[route] || 0) + 1;
            // Route performance tracking
            if (!this.metrics.routePerformance[route]) {
                this.metrics.routePerformance[route] = {
                    totalRequests: 0,
                    totalErrors: 0,
                    averageResponseTime: 0,
                    minResponseTime: Infinity,
                    maxResponseTime: 0,
                    responseTimes: []
                };
            }
            const routePerf = this.metrics.routePerformance[route];
            routePerf.totalRequests++;
            if (logEntry.responseTime) {
                routePerf.responseTimes.push(logEntry.responseTime);
                routePerf.minResponseTime = Math.min(routePerf.minResponseTime, logEntry.responseTime);
                routePerf.maxResponseTime = Math.max(routePerf.maxResponseTime, logEntry.responseTime);
                routePerf.averageResponseTime = routePerf.responseTimes.reduce((a, b) => a + b, 0) / routePerf.responseTimes.length;
            }
            if (logEntry.statusCode >= 400) {
                routePerf.totalErrors++;
            }
        }
        // Error tracking
        if (logEntry.statusCode >= 400) {
            this.metrics.totalErrors++;
            // Error type tracking
            const errorType = logEntry.statusCode >= 500 ? 'server' : 'client';
            this.metrics.errorTypes[errorType] = (this.metrics.errorTypes[errorType] || 0) + 1;
            // Error route tracking
            if (route) {
                this.metrics.errorRoutes[route] = (this.metrics.errorRoutes[route] || 0) + 1;
            }
            // Error message tracking (if available)
            if (logEntry.errorMessage) {
                this.metrics.errorMessages[logEntry.errorMessage] = (this.metrics.errorMessages[logEntry.errorMessage] || 0) + 1;
            }
        }
        else if (logEntry.statusCode >= 200 && logEntry.statusCode < 300) {
            this.metrics.totalSuccess++;
        }
        else if (logEntry.statusCode >= 300 && logEntry.statusCode < 400) {
            this.metrics.totalWarnings++;
        }
        // Performance metrics
        if (logEntry.responseTime) {
            const currentAvg = this.metrics.averageResponseTime;
            const count = this.metrics.totalRequests;
            this.metrics.averageResponseTime = ((currentAvg * (count - 1)) + logEntry.responseTime) / count;
            // Min/Max response time
            this.metrics.minResponseTime = Math.min(this.metrics.minResponseTime, logEntry.responseTime);
            this.metrics.maxResponseTime = Math.max(this.metrics.maxResponseTime, logEntry.responseTime);
            // Calculate percentiles (simplified - in production you'd want a proper percentile calculation)
            this.calculateResponseTimePercentiles();
        }
        // Client analytics
        if (logEntry.userAgent) {
            this.metrics.userAgents[logEntry.userAgent] = (this.metrics.userAgents[logEntry.userAgent] || 0) + 1;
        }
        if (logEntry.ip) {
            this.metrics.ipAddresses[logEntry.ip] = (this.metrics.ipAddresses[logEntry.ip] || 0) + 1;
        }
        // Time-based analytics
        const timestamp = new Date(logEntry.timestamp);
        const minuteKey = timestamp.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
        const hourKey = timestamp.toISOString().slice(0, 13); // YYYY-MM-DDTHH
        this.metrics.requestsPerMinute[minuteKey] = (this.metrics.requestsPerMinute[minuteKey] || 0) + 1;
        this.metrics.requestsPerHour[hourKey] = (this.metrics.requestsPerHour[hourKey] || 0) + 1;
        // Update system metrics
        this.metrics.memoryUsage = process.memoryUsage();
        this.metrics.cpuUsage = process.cpuUsage();
        // Update top clients
        this.updateTopClients(logEntry);
    }
    rebuildMetrics() {
        this.metrics = this.initializeMetrics();
        [...this.memoryLogs, ...this.archivedLogs].forEach(log => {
            this.updateMetrics(log);
        });
    }
    getTopRoutes(limit = 10) {
        return Object.entries(this.metrics.routes)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([route, count]) => ({ route, count }));
    }
    calculateResponseTimePercentiles() {
        // Collect all response times from all routes
        const allResponseTimes = [];
        Object.values(this.metrics.routePerformance).forEach(route => {
            allResponseTimes.push(...route.responseTimes);
        });
        if (allResponseTimes.length === 0)
            return;
        // Sort response times
        allResponseTimes.sort((a, b) => a - b);
        // Calculate percentiles
        this.metrics.responseTimePercentiles = {
            p50: allResponseTimes[Math.floor(allResponseTimes.length * 0.5)],
            p90: allResponseTimes[Math.floor(allResponseTimes.length * 0.9)],
            p95: allResponseTimes[Math.floor(allResponseTimes.length * 0.95)],
            p99: allResponseTimes[Math.floor(allResponseTimes.length * 0.99)]
        };
    }
    updateTopClients(logEntry) {
        const clientKey = logEntry.ip || 'unknown';
        const existingClient = this.metrics.topClients.find(c => c.ip === clientKey);
        if (existingClient) {
            existingClient.requests++;
            existingClient.lastSeen = logEntry.timestamp;
        }
        else {
            this.metrics.topClients.push({
                ip: clientKey,
                userAgent: logEntry.userAgent,
                requests: 1,
                firstSeen: logEntry.timestamp,
                lastSeen: logEntry.timestamp
            });
        }
        // Keep only top 20 clients
        this.metrics.topClients.sort((a, b) => b.requests - a.requests);
        this.metrics.topClients = this.metrics.topClients.slice(0, 20);
    }
    getPerformanceMetrics() {
        return {
            responseTime: {
                average: this.metrics.averageResponseTime,
                min: this.metrics.minResponseTime === Infinity ? 0 : this.metrics.minResponseTime,
                max: this.metrics.maxResponseTime,
                percentiles: this.metrics.responseTimePercentiles
            },
            throughput: {
                requestsPerSecond: this.metrics.totalRequests / (Date.now() - new Date(this.metrics.startTime).getTime()) * 1000,
                requestsPerMinute: Object.values(this.metrics.requestsPerMinute).reduce((a, b) => a + b, 0),
                requestsPerHour: Object.values(this.metrics.requestsPerHour).reduce((a, b) => a + b, 0)
            },
            errorRate: this.metrics.totalRequests > 0 ? (this.metrics.totalErrors / this.metrics.totalRequests * 100) : 0,
            successRate: this.metrics.totalRequests > 0 ? (this.metrics.totalSuccess / this.metrics.totalRequests * 100) : 0
        };
    }
    getClientAnalytics() {
        return {
            topUserAgents: Object.entries(this.metrics.userAgents)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([ua, count]) => ({ userAgent: ua, count })),
            topIPs: Object.entries(this.metrics.ipAddresses)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([ip, count]) => ({ ip, count })),
            topClients: this.metrics.topClients
        };
    }
    getErrorAnalytics() {
        return {
            errorTypes: this.metrics.errorTypes,
            topErrorRoutes: Object.entries(this.metrics.errorRoutes)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([route, count]) => ({ route, count })),
            topErrorMessages: Object.entries(this.metrics.errorMessages)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([message, count]) => ({ message, count }))
        };
    }
    getTimeAnalytics() {
        const hours = Object.entries(this.metrics.requestsPerHour)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([hour, count]) => ({ hour, count }));
        const minutes = Object.entries(this.metrics.requestsPerMinute)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-60) // Last 60 minutes
            .map(([minute, count]) => ({ minute, count }));
        return { hours, minutes };
    }
    // Graceful shutdown
    async shutdown() {
        console.log('🔄 Shutting down Enhanced LogStore...');
        if (this.logStream) {
            this.logStream.end();
        }
        if (this.archiveStream) {
            this.archiveStream.end();
        }
        if (this.redisClient) {
            await this.redisClient.quit();
        }
        if (this.mongoClient) {
            await this.mongoClient.close();
        }
        console.log('✅ Enhanced LogStore shutdown complete');
    }
}
export default PersistentLogStore;
//# sourceMappingURL=persistentLogStore.js.map