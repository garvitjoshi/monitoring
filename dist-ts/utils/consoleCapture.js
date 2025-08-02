import { EventEmitter } from 'events';
class ConsoleCapture extends EventEmitter {
    constructor() {
        super();
        this.logs = [];
        this.maxLogs = 2500; // Keep last 2500 console logs
        this.originalConsole = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info,
            debug: console.debug
        };
        this.isCapturing = false;
        // Add a test log to verify the endpoint works
        this.captureLog('info', ['🧪 Test log from consoleCapture constructor']);
    }
    start() {
        if (this.isCapturing)
            return;
        console.log('🔧 Console capture starting...');
        // Store original console methods
        this.originalConsole = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info,
            debug: console.debug
        };
        // Force capture to work by directly calling captureLog
        this.captureLog('info', ['🎯 Console capture started - terminal logs now streaming!']);
        this.captureLog('info', ['✅ Console capture is now active and capturing logs!']);
        // Intercept console methods with more robust approach
        const originalLog = console.log;
        const originalError = console.error;
        const originalWarn = console.warn;
        const originalInfo = console.info;
        const originalDebug = console.debug;
        console.log = (...args) => {
            this.captureLog('info', args);
            originalLog.apply(console, args);
        };
        console.error = (...args) => {
            this.captureLog('error', args);
            originalError.apply(console, args);
        };
        console.warn = (...args) => {
            this.captureLog('warn', args);
            originalWarn.apply(console, args);
        };
        console.info = (...args) => {
            this.captureLog('info', args);
            originalInfo.apply(console, args);
        };
        console.debug = (...args) => {
            this.captureLog('debug', args);
            originalDebug.apply(console, args);
        };
        this.isCapturing = true;
        // Capture process events
        this.captureProcessEvents();
        console.log('🎯 Console capture started - terminal logs now streaming!');
        console.log('✅ Console capture is now active and capturing logs!');
    }
    stop() {
        if (!this.isCapturing)
            return;
        // Restore original console methods
        Object.assign(console, this.originalConsole);
        this.isCapturing = false;
        console.log('🛑 Console capture stopped');
    }
    captureLog(level, args) {
        const timestamp = new Date().toISOString();
        const message = args.map(arg => {
            if (typeof arg === 'object') {
                try {
                    return JSON.stringify(arg, null, 2);
                }
                catch (e) {
                    return String(arg);
                }
            }
            return String(arg);
        }).join(' ');
        const logEntry = {
            id: `console_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp,
            level,
            type: 'console',
            message: message,
            source: 'server'
        };
        // Debug: Log to original console to verify capture is working
        this.originalConsole.log(`🔍 Console capture: ${level} - ${message}`);
        // Add to logs array (newest first)
        this.logs.unshift(logEntry);
        // Maintain circular buffer
        if (this.logs.length > this.maxLogs) {
            this.logs = this.logs.slice(0, this.maxLogs);
        }
        // Emit for real-time streaming
        this.emit('newConsoleLog', logEntry);
    }
    getLogs(limit = 100) {
        return this.logs.slice(0, limit);
    }
    clearLogs() {
        this.logs = [];
        this.emit('consoleClear');
    }
    // Capture process events too
    captureProcessEvents() {
        process.on('uncaughtException', (error) => {
            this.captureLog('error', [`💥 Uncaught Exception: ${error.message}`, error.stack]);
        });
        process.on('unhandledRejection', (reason, promise) => {
            this.captureLog('error', [`🚨 Unhandled Promise Rejection:`, reason]);
        });
        process.on('warning', (warning) => {
            this.captureLog('warn', [`⚠️ Process Warning: ${warning.message}`]);
        });
        // Capture startup logs
        this.captureLog('info', ['🚀 Server process started']);
        this.captureLog('info', [`📊 Node.js version: ${process.version}`]);
        this.captureLog('info', [`🏠 Working directory: ${process.cwd()}`]);
        this.captureLog('info', [`🆔 Process ID: ${process.pid}`]);
    }
}
// Create singleton instance
const consoleCapture = new ConsoleCapture();
export default consoleCapture;
//# sourceMappingURL=consoleCapture.js.map