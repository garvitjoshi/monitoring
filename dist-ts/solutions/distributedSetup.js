import PersistentLogStore from '../utils/persistentLogStore.js';
import { createClient } from 'redis';
/**
 * SOLUTION 1: Redis-based Distributed Monitoring
 * Solves: 🏠 Single Instance - No cross-server sharing
 */
export class DistributedMonitoringCluster {
    constructor(options = {}) {
        this.instances = new Map();
        this.aggregatedMetrics = {};
        this.redisUrl = options.redisUrl;
        this.clusterName = options.clusterName || 'monitoring-cluster';
        this.redisPrefix = options.redisPrefix || 'monitoring';
    }
    async initialize() {
        // Setup Redis client for cluster coordination
        this.redis = createClient({ url: this.redisUrl });
        await this.redis.connect();
        // Subscribe to cluster events
        this.subscriber = this.redis.duplicate();
        await this.subscriber.connect();
        await this.subscriber.subscribe(`${this.redisPrefix}:${this.clusterName}:heartbeat`, (message) => {
            this.handleInstanceHeartbeat(JSON.parse(message));
        });
        await this.subscriber.subscribe(`${this.redisPrefix}:${this.clusterName}:metrics`, (message) => {
            this.handleInstanceMetrics(JSON.parse(message));
        });
        console.log(`🌐 Distributed monitoring cluster "${this.clusterName}" initialized`);
    }
    // Register a new monitoring instance
    async registerInstance(instanceId, logStore) {
        this.instances.set(instanceId, {
            logStore,
            lastHeartbeat: Date.now(),
            metrics: {}
        });
        // Send periodic heartbeats
        setInterval(() => {
            this.sendHeartbeat(instanceId, logStore);
        }, 30000);
        // Send periodic metrics
        setInterval(() => {
            this.sendMetrics(instanceId, logStore);
        }, 60000);
        console.log(`📡 Instance ${instanceId} registered to cluster`);
    }
    async sendHeartbeat(instanceId, logStore) {
        const heartbeat = {
            instanceId,
            timestamp: Date.now(),
            status: 'healthy',
            memoryUsage: process.memoryUsage(),
            logCount: logStore.memoryLogs.length
        };
        await this.redis.publish(`${this.redisPrefix}:${this.clusterName}:heartbeat`, JSON.stringify(heartbeat));
    }
    async sendMetrics(instanceId, logStore) {
        const metrics = {
            instanceId,
            timestamp: Date.now(),
            metrics: logStore.getMetrics()
        };
        await this.redis.publish(`${this.redisPrefix}:${this.clusterName}:metrics`, JSON.stringify(metrics));
    }
    handleInstanceHeartbeat(heartbeat) {
        const instance = this.instances.get(heartbeat.instanceId);
        if (instance) {
            instance.lastHeartbeat = heartbeat.timestamp;
            instance.status = heartbeat.status;
        }
        else {
            // New instance discovered
            this.instances.set(heartbeat.instanceId, {
                logStore: null,
                lastHeartbeat: heartbeat.timestamp,
                metrics: {}
            });
        }
    }
    handleInstanceMetrics(metricsData) {
        const instance = this.instances.get(metricsData.instanceId);
        if (instance) {
            instance.metrics = metricsData.metrics;
        }
        // Aggregate metrics across all instances
        this.aggregateClusterMetrics();
    }
    aggregateClusterMetrics() {
        const aggregated = {
            totalRequests: 0,
            totalErrors: 0,
            averageResponseTime: 0,
            requests: { GET: 0, POST: 0, PUT: 0, DELETE: 0, PATCH: 0, OPTIONS: 0, HEAD: 0 },
            statusCodes: {},
            routes: {},
            instances: this.instances.size,
            healthyInstances: 0
        };
        let totalResponseTime = 0;
        let totalRequestCount = 0;
        for (const [instanceId, instance] of this.instances) {
            if (!instance.metrics)
                continue;
            const metrics = instance.metrics;
            // Check instance health (heartbeat within last 2 minutes)
            if (Date.now() - instance.lastHeartbeat < 120000) {
                aggregated.healthyInstances++;
            }
            aggregated.totalRequests += metrics.totalRequests || 0;
            aggregated.totalErrors += metrics.totalErrors || 0;
            // Aggregate HTTP methods
            Object.keys(aggregated.requests).forEach(method => {
                aggregated.requests[method] += metrics.requests?.[method] || 0;
            });
            // Aggregate status codes
            Object.entries(metrics.statusCodes || {}).forEach(([code, count]) => {
                aggregated.statusCodes[code] = (aggregated.statusCodes[code] || 0) + count;
            });
            // Aggregate routes
            Object.entries(metrics.routes || {}).forEach(([route, count]) => {
                aggregated.routes[route] = (aggregated.routes[route] || 0) + count;
            });
            // Calculate weighted average response time
            if (metrics.averageResponseTime && metrics.totalRequests) {
                totalResponseTime += metrics.averageResponseTime * metrics.totalRequests;
                totalRequestCount += metrics.totalRequests;
            }
        }
        if (totalRequestCount > 0) {
            aggregated.averageResponseTime = totalResponseTime / totalRequestCount;
        }
        this.aggregatedMetrics = aggregated;
    }
    getClusterMetrics() {
        return {
            ...this.aggregatedMetrics,
            timestamp: Date.now(),
            clusterName: this.clusterName
        };
    }
    getInstanceHealth() {
        const health = [];
        for (const [instanceId, instance] of this.instances) {
            const timeSinceHeartbeat = Date.now() - instance.lastHeartbeat;
            health.push({
                instanceId,
                status: timeSinceHeartbeat < 120000 ? 'healthy' : 'unhealthy',
                lastHeartbeat: instance.lastHeartbeat,
                timeSinceHeartbeat,
                logCount: instance.metrics?.memoryLogs || 0
            });
        }
        return health;
    }
    async shutdown() {
        if (this.redis)
            await this.redis.quit();
        if (this.subscriber)
            await this.subscriber.quit();
        console.log('🔄 Distributed monitoring cluster shutdown');
    }
}
/**
 * SOLUTION 2: Database-based Centralized Logging
 * Alternative approach using database for cross-instance sharing
 */
export class DatabaseLogStore extends PersistentLogStore {
    constructor(options = {}) {
        super(options);
        this.dbConfig = options.database;
        this.db = null;
    }
    async initialize() {
        await super.initialize();
        if (this.dbConfig?.type === 'mongodb') {
            await this.initializeMongoDB();
        }
        else if (this.dbConfig?.type === 'postgresql') {
            await this.initializePostgreSQL();
        }
    }
    async initializeMongoDB() {
        try {
            const { MongoClient } = await import('mongodb');
            this.db = new MongoClient(this.dbConfig.url);
            await this.db.connect();
            this.logsCollection = this.db.db(this.dbConfig.database).collection('monitoring_logs');
            this.metricsCollection = this.db.db(this.dbConfig.database).collection('monitoring_metrics');
            // Create indexes for performance
            await this.logsCollection.createIndex({ timestamp: -1 });
            await this.logsCollection.createIndex({ instanceId: 1, timestamp: -1 });
            console.log('📊 MongoDB persistence initialized');
        }
        catch (error) {
            console.warn('⚠️ MongoDB not available, falling back to file persistence');
        }
    }
    async addLog(logEntry) {
        // Add to memory and files as usual
        super.addLog(logEntry);
        // Also persist to database for cross-instance access
        if (this.logsCollection) {
            try {
                await this.logsCollection.insertOne({
                    ...logEntry,
                    insertedAt: new Date()
                });
            }
            catch (error) {
                console.error('Failed to persist log to database:', error);
            }
        }
    }
    async getDistributedLogs(options = {}) {
        if (!this.logsCollection) {
            return this.getLogs(options); // Fallback to memory
        }
        const { limit = 50, offset = 0, instanceId, startDate, endDate } = options;
        const query = {};
        if (instanceId) {
            query.instanceId = instanceId;
        }
        if (startDate || endDate) {
            query.timestamp = {};
            if (startDate)
                query.timestamp.$gte = new Date(startDate);
            if (endDate)
                query.timestamp.$lte = new Date(endDate);
        }
        const logs = await this.logsCollection
            .find(query)
            .sort({ timestamp: -1 })
            .skip(offset)
            .limit(limit)
            .toArray();
        const total = await this.logsCollection.countDocuments(query);
        return { logs, total, source: 'distributed' };
    }
}
// Usage Examples:
export const distributedSetupExamples = {
    // Load balancer with 3 instances
    loadBalancerSetup: async () => {
        const cluster = new DistributedMonitoringCluster({
            redisUrl: 'redis://redis-cluster:6379',
            clusterName: 'web-app-cluster'
        });
        await cluster.initialize();
        // Each app instance registers itself
        const instance1 = new PersistentLogStore({
            instanceId: 'web-app-1',
            enableDistributed: true,
            redisUrl: 'redis://redis-cluster:6379'
        });
        const instance2 = new PersistentLogStore({
            instanceId: 'web-app-2',
            enableDistributed: true,
            redisUrl: 'redis://redis-cluster:6379'
        });
        await cluster.registerInstance('web-app-1', instance1);
        await cluster.registerInstance('web-app-2', instance2);
        return cluster;
    },
    // Microservices setup
    microservicesSetup: async () => {
        const services = ['auth-service', 'user-service', 'payment-service'];
        const cluster = new DistributedMonitoringCluster({
            redisUrl: process.env.REDIS_URL,
            clusterName: 'microservices-cluster'
        });
        await cluster.initialize();
        for (const service of services) {
            const logStore = new PersistentLogStore({
                instanceId: service,
                enableDistributed: true,
                redisUrl: process.env.REDIS_URL,
                maxMemoryLogs: 500, // Smaller memory footprint per service
            });
            await cluster.registerInstance(service, logStore);
        }
        return cluster;
    }
};
export default {
    DistributedMonitoringCluster,
    DatabaseLogStore,
    distributedSetupExamples
};
//# sourceMappingURL=distributedSetup.js.map