import express from 'express';
export default function setupClusterRoutes(logStore, cluster = null) {
    const router = express.Router();
    // Cluster-specific endpoints
    if (cluster) {
        // Get cluster overview
        router.get('/overview', (req, res) => {
            try {
                const clusterMetrics = cluster.getClusterMetrics();
                const instanceHealth = cluster.getInstanceHealth();
                res.json({
                    cluster: clusterMetrics,
                    instances: instanceHealth,
                    summary: {
                        totalInstances: instanceHealth.length,
                        healthyInstances: instanceHealth.filter(i => i.status === 'healthy').length,
                        totalRequests: clusterMetrics.totalRequests,
                        totalErrors: clusterMetrics.totalErrors,
                        errorRate: clusterMetrics.totalRequests > 0 ?
                            (clusterMetrics.totalErrors / clusterMetrics.totalRequests * 100).toFixed(2) : 0
                    }
                });
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to fetch cluster information', message: error.message });
            }
        });
        // Get instance-specific logs
        router.get('/instances/:instanceId/logs', async (req, res) => {
            try {
                const instanceId = req.params.instanceId;
                const options = {
                    limit: parseInt(req.query.limit) || 50,
                    offset: parseInt(req.query.offset) || 0,
                    instanceId
                };
                let result;
                if (logStore.getLogsFromMongoDB) {
                    result = await logStore.getLogsFromMongoDB(options);
                }
                else {
                    result = logStore.getLogs(options);
                }
                res.json(result);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to fetch instance logs', message: error.message });
            }
        });
        // Get cluster health
        router.get('/health', (req, res) => {
            try {
                const health = cluster.getClusterHealth();
                res.json(health);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to fetch cluster health', message: error.message });
            }
        });
        // Get cluster metrics
        router.get('/metrics', (req, res) => {
            try {
                const metrics = cluster.getClusterMetrics();
                res.json(metrics);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to fetch cluster metrics', message: error.message });
            }
        });
        // Get instance list
        router.get('/instances', (req, res) => {
            try {
                const instances = cluster.getInstanceHealth();
                res.json(instances);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to fetch instances', message: error.message });
            }
        });
        // Broadcast event to cluster
        router.post('/broadcast', (req, res) => {
            try {
                const { event, data } = req.body;
                cluster.broadcastEvent({ event, data, timestamp: new Date().toISOString() });
                res.json({ message: 'Event broadcasted to cluster' });
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to broadcast event', message: error.message });
            }
        });
    }
    else {
        // Return empty responses when cluster is not available
        router.get('/overview', (req, res) => {
            res.json({
                message: 'Cluster not available',
                cluster: null,
                instances: [],
                summary: {
                    totalInstances: 0,
                    healthyInstances: 0,
                    totalRequests: 0,
                    totalErrors: 0,
                    errorRate: 0
                }
            });
        });
        router.get('/health', (req, res) => {
            res.json({
                status: 'not_available',
                message: 'Cluster monitoring not enabled'
            });
        });
        router.get('/metrics', (req, res) => {
            res.json({
                message: 'Cluster metrics not available',
                totalRequests: 0,
                totalErrors: 0,
                routes: {}
            });
        });
        router.get('/instances', (req, res) => {
            res.json([]);
        });
    }
    return router;
}
//# sourceMappingURL=cluster.js.map