import fs from 'fs/promises';
import path from 'path';
import { createWriteStream } from 'fs';
import { MemoryLogStore } from './memory.js';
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
    constructor(options = {}) {
        super(options);
        // File handles and streams
        this.logStream = null;
        this.archiveStream = null;
        // Background tasks
        this.flushInterval = null;
        this.rotationInterval = null;
        // Initialize persistence
        this.initializePersistence();
    }
    /**
     * Initialize file persistence
     */
    async initializePersistence() {
        if (!this.config.enablePersistence) {
            return;
        }
        try {
            // Create directories
            await fs.mkdir(this.config.persistenceDir, { recursive: true });
            // Initialize log file stream
            const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            this.logStream = createWriteStream(logFile, { flags: 'a' });
            // Initialize archive file stream
            const archiveFile = path.join(this.config.persistenceDir, 'monitoring-archive.jsonl');
            this.archiveStream = createWriteStream(archiveFile, { flags: 'a' });
            // Load persisted logs
            await this.loadPersistedLogs();
            // Start background tasks
            this.startBackgroundTasks();
            console.log(`💾 [Persistence] Initialized - Directory: ${this.config.persistenceDir}`);
        }
        catch (error) {
            console.error('❌ Failed to initialize persistence:', error);
            this.config.enablePersistence = false;
        }
    }
    /**
     * Load persisted logs from disk
     */
    async loadPersistedLogs() {
        try {
            const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            // Check if log file exists
            try {
                await fs.access(logFile);
            }
            catch {
                console.log('💾 [Persistence] No existing log file found');
                return;
            }
            // Read and parse log file
            const logContent = await fs.readFile(logFile, 'utf8');
            const lines = logContent.trim().split('\n').filter(line => line.trim());
            console.log(`💾 [Persistence] Loading ${lines.length} persisted logs...`);
            // Parse and add logs (limit to prevent memory issues)
            const maxLoad = Math.min(lines.length, this.config.maxMemoryLogs);
            const logsToLoad = lines.slice(-maxLoad);
            for (const line of logsToLoad) {
                try {
                    const logEntry = JSON.parse(line);
                    this.memoryLogs.push(logEntry);
                }
                catch (parseError) {
                    console.warn('⚠️ [Persistence] Failed to parse log entry:', parseError.message);
                }
            }
            // Maintain memory limits
            if (this.memoryLogs.length > this.config.maxMemoryLogs) {
                const excess = this.memoryLogs.length - this.config.maxMemoryLogs;
                this.memoryLogs = this.memoryLogs.slice(excess);
            }
            console.log(`💾 [Persistence] Loaded ${logsToLoad.length} logs into memory`);
        }
        catch (error) {
            console.error('❌ Failed to load persisted logs:', error);
        }
    }
    /**
     * Start background tasks
     */
    startBackgroundTasks() {
        // Periodic flush to disk
        if (this.config.enablePersistence && this.logStream) {
            this.flushInterval = setInterval(() => {
                this.flushToDisk();
            }, this.config.flushInterval);
        }
        // Periodic log rotation
        this.rotationInterval = setInterval(() => {
            this.rotateLogFiles();
        }, 24 * 60 * 60 * 1000); // Daily rotation
    }
    /**
     * Flush logs to disk
     */
    flushToDisk() {
        if (!this.logStream)
            return;
        try {
            // Flush the stream
            this.logStream.flush();
        }
        catch (error) {
            console.error('❌ Failed to flush logs to disk:', error);
        }
    }
    /**
     * Rotate log files
     */
    async rotateLogFiles() {
        try {
            const timestamp = new Date().toISOString().split('T')[0];
            const oldLogFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            const newLogFile = path.join(this.config.persistenceDir, `monitoring-${timestamp}.jsonl`);
            // Check if current log file exists and has content
            try {
                const stats = await fs.stat(oldLogFile);
                if (stats.size > 0) {
                    // Rename current log file
                    await fs.rename(oldLogFile, newLogFile);
                    // Create new log file
                    this.logStream = createWriteStream(oldLogFile, { flags: 'a' });
                    console.log(`🔄 [Persistence] Rotated log file to: ${newLogFile}`);
                }
            }
            catch (error) {
                // File doesn't exist or is empty, create new one
                this.logStream = createWriteStream(oldLogFile, { flags: 'a' });
            }
        }
        catch (error) {
            console.error('❌ Failed to rotate log files:', error);
        }
    }
    /**
     * Override addLog to include persistence
     */
    addLog(logEntry) {
        // Call parent addLog first
        super.addLog(logEntry);
        // Persist if enabled
        if (this.config.enablePersistence && this.logStream) {
            try {
                const enhancedLogEntry = {
                    ...logEntry,
                    instanceId: this.config.instanceId,
                    persistent: this.config.enablePersistence
                };
                this.logStream.write(JSON.stringify(enhancedLogEntry) + '\n');
            }
            catch (error) {
                console.error('❌ Failed to persist log:', error);
            }
        }
    }
    /**
     * Export logs to different formats
     */
    async exportLogs(format = 'json', options = {}) {
        const logs = this.getLogs(options);
        switch (format.toLowerCase()) {
            case 'json':
                return JSON.stringify(logs, null, 2);
            case 'csv':
                const csvHeader = 'timestamp,level,method,url,statusCode,responseTime,message\n';
                const csvRows = logs.logs.map(log => `"${log.timestamp}","${log.level}","${log.method}","${log.url}","${log.statusCode}","${log.responseTime}","${log.message}"`).join('\n');
                return csvHeader + csvRows;
            case 'jsonl':
                return logs.logs.map(log => JSON.stringify(log)).join('\n');
            default:
                throw new Error(`Unsupported export format: ${format}`);
        }
    }
    /**
     * Get persistence statistics
     */
    async getPersistenceStats() {
        try {
            const logFile = path.join(this.config.persistenceDir, 'monitoring.jsonl');
            const archiveFile = path.join(this.config.persistenceDir, 'monitoring-archive.jsonl');
            let logFileSize = 0;
            let archiveFileSize = 0;
            try {
                const logStats = await fs.stat(logFile);
                logFileSize = logStats.size;
            }
            catch { }
            try {
                const archiveStats = await fs.stat(archiveFile);
                archiveFileSize = archiveStats.size;
            }
            catch { }
            return {
                enabled: this.config.enablePersistence,
                directory: this.config.persistenceDir,
                files: {
                    log: {
                        path: logFile,
                        size: logFileSize,
                        sizeMB: (logFileSize / 1024 / 1024).toFixed(2)
                    },
                    archive: {
                        path: archiveFile,
                        size: archiveFileSize,
                        sizeMB: (archiveFileSize / 1024 / 1024).toFixed(2)
                    }
                },
                totalSize: logFileSize + archiveFileSize,
                totalSizeMB: ((logFileSize + archiveFileSize) / 1024 / 1024).toFixed(2)
            };
        }
        catch (error) {
            console.error('❌ Failed to get persistence stats:', error);
            return {
                enabled: false,
                error: error.message
            };
        }
    }
    /**
     * Clean up old log files
     */
    async cleanupOldLogFiles() {
        try {
            const files = await fs.readdir(this.config.persistenceDir);
            const cutoffTime = Date.now() - (7 * 24 * 60 * 60 * 1000); // 7 days ago
            let deletedCount = 0;
            for (const file of files) {
                if (file.startsWith('monitoring-') && file.endsWith('.jsonl')) {
                    const filePath = path.join(this.config.persistenceDir, file);
                    const stats = await fs.stat(filePath);
                    if (stats.mtime.getTime() < cutoffTime) {
                        await fs.unlink(filePath);
                        deletedCount++;
                        console.log(`🗑️ [Persistence] Deleted old log file: ${file}`);
                    }
                }
            }
            console.log(`🗑️ [Persistence] Cleaned up ${deletedCount} old log files`);
        }
        catch (error) {
            console.error('❌ Failed to cleanup old log files:', error);
        }
    }
    /**
     * Override shutdown to close file streams
     */
    async shutdown() {
        console.log('🛑 Persistent LogStore shutting down...');
        // Stop background tasks
        if (this.flushInterval) {
            clearInterval(this.flushInterval);
        }
        if (this.rotationInterval) {
            clearInterval(this.rotationInterval);
        }
        // Close file streams
        if (this.logStream) {
            this.logStream.end();
        }
        if (this.archiveStream) {
            this.archiveStream.end();
        }
        // Call parent shutdown
        await super.shutdown();
    }
}
//# sourceMappingURL=persistence.js.map