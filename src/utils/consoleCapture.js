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
    if (this.isCapturing) return;
    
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
  }

  stop() {
    if (!this.isCapturing) return;
    
    // Restore original console methods
    console.log = this.originalConsole.log;
    console.error = this.originalConsole.error;
    console.warn = this.originalConsole.warn;
    console.info = this.originalConsole.info;
    console.debug = this.originalConsole.debug;
    
    this.isCapturing = false;
  }

  captureLog(level, args) {
    try {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      const logEntry = {
        id: `console_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        level: level,
        type: 'console',
        message: message,
        source: 'server'
      };
      
      this.logs.unshift(logEntry);
      
      // Keep only the last maxLogs
      if (this.logs.length > this.maxLogs) {
        this.logs = this.logs.slice(0, this.maxLogs);
      }
      
      this.emit('newConsoleLog', logEntry);
      
      // Also log to original console for debugging
      this.originalConsole.log(`🔍 Console capture: ${level} - ${message}`);
      
    } catch (error) {
      console.error('❌ Error in console capture:', error);
    }
  }

  getLogs(limit = 1000) {
    return this.logs.slice(0, limit);
  }

  clearLogs() {
    this.logs = [];
    this.emit('consoleClear');
  }

  captureProcessEvents() {
    try {
      // Capture process start info
      this.captureLog('info', ['🚀 Server process started']);
      this.captureLog('info', [`📊 Node.js version: ${process.version}`]);
      this.captureLog('info', [`🏠 Working directory: ${process.cwd()}`]);
      this.captureLog('info', [`🆔 Process ID: ${process.pid}`]);
      
      // Capture uncaught exceptions
      process.on('uncaughtException', (error) => {
        this.captureLog('error', [`❌ Uncaught Exception: ${error.message}`]);
        this.captureLog('error', [`📚 Stack: ${error.stack}`]);
      });
      
      // Capture unhandled promise rejections
      process.on('unhandledRejection', (reason, promise) => {
        this.captureLog('error', [`❌ Unhandled Promise Rejection: ${reason}`]);
      });
      
    } catch (error) {
      console.error('❌ Error setting up process event capture:', error);
    }
  }
}

export default new ConsoleCapture(); 