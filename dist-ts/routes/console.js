import express from 'express';
import consoleCapture from '../utils/consoleCapture.js';
export default function setupConsoleRoutes() {
    const router = express.Router();
    // Get console/terminal logs
    router.get('/logs', (req, res) => {
        try {
            const limit = parseInt(req.query.limit) || 1000;
            const logs = consoleCapture.getLogs(limit);
            res.json({
                logs,
                total: logs.length,
                timestamp: new Date().toISOString()
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to fetch console logs', message: error.message });
        }
    });
    // Server-Sent Events endpoint for real-time console logs
    router.get('/stream', (req, res) => {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        // Send initial connection message
        res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);
        const onNewConsoleLog = (log) => {
            res.write(`data: ${JSON.stringify({ type: 'console-log', data: log })}\n\n`);
        };
        const onConsoleClear = () => {
            res.write(`data: ${JSON.stringify({ type: 'console-cleared', timestamp: new Date().toISOString() })}\n\n`);
        };
        consoleCapture.on('newConsoleLog', onNewConsoleLog);
        consoleCapture.on('consoleClear', onConsoleClear);
        // Cleanup on client disconnect
        req.on('close', () => {
            consoleCapture.removeListener('newConsoleLog', onNewConsoleLog);
            consoleCapture.removeListener('consoleClear', onConsoleClear);
        });
    });
    // Clear console logs
    router.delete('/logs', (req, res) => {
        try {
            consoleCapture.clearLogs();
            res.json({
                message: 'Console logs cleared successfully',
                timestamp: new Date().toISOString()
            });
        }
        catch (error) {
            res.status(500).json({ error: 'Failed to clear console logs', message: error.message });
        }
    });
    return router;
}
//# sourceMappingURL=console.js.map