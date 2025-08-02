/**
 * Portable Unified Error Handling Utility
 * Single function for all error handling scenarios with automatic detection
 * Integrated with monitoring system for comprehensive logging
 */
/**
 * Automatically extracts context from function parameters
 * @param {Function} fn - The function to analyze
 * @param {Array} args - The arguments passed to the function
 * @returns {Object} - Context object with parameter names and values
 */
const extractContextFromArgs = (fn, args) => {
    try {
        // Get function parameter names
        const fnStr = fn.toString();
        const paramMatch = fnStr.match(/\(([^)]*)\)/);
        if (!paramMatch)
            return {};
        const paramNames = paramMatch[1]
            .split(',')
            .map(p => p.trim())
            .filter(p => p && p !== '...args');
        // Create context object with parameter names and values
        const context = {};
        paramNames.forEach((name, index) => {
            if (args[index] !== undefined) {
                // Handle different types of parameters
                if (typeof args[index] === 'object' && args[index] !== null) {
                    // For objects, include key properties
                    if (Array.isArray(args[index])) {
                        context[name] = `Array(${args[index].length})`;
                    }
                    else {
                        const keys = Object.keys(args[index]);
                        if (keys.length <= 3) {
                            context[name] = args[index];
                        }
                        else {
                            context[name] = `Object(${keys.length} keys)`;
                        }
                    }
                }
                else {
                    context[name] = args[index];
                }
            }
        });
        return context;
    }
    catch (error) {
        return {};
    }
};
/**
 * Detects if a function is an Express request handler
 * @param {Function} fn - The function to check
 * @returns {boolean} - True if it's an Express handler
 */
const isExpressHandler = (fn) => {
    try {
        const fnStr = fn.toString();
        return fnStr.includes('req') && fnStr.includes('res');
    }
    catch {
        return false;
    }
};
/**
 * Detects if a function is a class method
 * @param {Function} fn - The function to check
 * @returns {boolean} - True if it's a class method
 */
const isClassMethod = (fn) => {
    try {
        const fnStr = fn.toString();
        return fnStr.includes('this.') || fnStr.includes('super.');
    }
    catch {
        return false;
    }
};
/**
 * Enhanced error logging with monitoring integration
 * @param {string} operationName - Name of the operation
 * @param {Error} error - The error object
 * @param {Object} context - Additional context
 * @param {Object} monitoring - Monitoring instance
 */
const logError = (operationName, error, context, monitoring) => {
    const errorLog = {
        level: 'ERROR',
        operation: operationName,
        error: error.message,
        stack: error.stack,
        context,
        timestamp: new Date().toISOString()
    };
    // Log to console
    console.error(`❌ Error in ${operationName}:`, errorLog);
    // Log to monitoring system if available
    if (monitoring && monitoring.logError) {
        monitoring.logError(errorLog);
    }
    else if (monitoring && monitoring.log) {
        monitoring.log('ERROR', errorLog);
    }
};
/**
 * Unified error handling function that automatically detects function type
 * @param {Function} fn - The function to wrap
 * @param {string} operationName - Name of the operation for logging
 * @param {Object} options - Additional options
 * @param {Object} monitoring - Monitoring instance for enhanced logging
 * @returns {Function} - Wrapped function with appropriate error handling
 */
export const tryCatch = (fn, operationName = 'unknown', options = {}, monitoring = null) => {
    // Auto-detect function type and apply appropriate wrapper
    if (isExpressHandler(fn)) {
        return withRequestErrorHandling(fn, operationName, monitoring);
    }
    else if (isClassMethod(fn)) {
        return withMethodErrorHandling(operationName, options, monitoring)(fn);
    }
    else {
        // Default to async error handling
        return withErrorHandling(fn, operationName, options, monitoring);
    }
};
/**
 * Wraps async functions with comprehensive error handling and automatic context extraction
 * @param {Function} fn - The async function to wrap
 * @param {string} operationName - Name of the operation for logging
 * @param {Object} options - Additional options
 * @param {Object} monitoring - Monitoring instance
 * @returns {Function} - Wrapped function with error handling
 */
export const withErrorHandling = (fn, operationName = 'unknown', options = {}, monitoring = null) => {
    return async (...args) => {
        // Automatically extract context from function parameters
        const autoContext = extractContextFromArgs(fn, args);
        const fullContext = {
            operation: operationName,
            ...autoContext,
            timestamp: new Date().toISOString()
        };
        try {
            const result = await fn(...args);
            return result;
        }
        catch (error) {
            // Enhanced error logging with monitoring integration
            logError(operationName, error, fullContext, monitoring);
            // Re-throw with enhanced message if specified
            if (options.enhanceError) {
                throw new Error(`${options.enhanceError}: ${error.message}`);
            }
            // Return default value if specified
            if (options.defaultValue !== undefined) {
                return options.defaultValue;
            }
            // Re-throw original error
            throw error;
        }
    };
};
/**
 * Wraps sync functions with comprehensive error handling and automatic context extraction
 * @param {Function} fn - The sync function to wrap
 * @param {string} operationName - Name of the operation for logging
 * @param {Object} options - Additional options
 * @param {Object} monitoring - Monitoring instance
 * @returns {Function} - Wrapped function with error handling
 */
export const withSyncErrorHandling = (fn, operationName = 'unknown', options = {}, monitoring = null) => {
    return (...args) => {
        // Automatically extract context from function parameters
        const autoContext = extractContextFromArgs(fn, args);
        const fullContext = {
            operation: operationName,
            ...autoContext,
            timestamp: new Date().toISOString()
        };
        try {
            const result = fn(...args);
            return result;
        }
        catch (error) {
            // Enhanced error logging with monitoring integration
            logError(operationName, error, fullContext, monitoring);
            // Re-throw with enhanced message if specified
            if (options.enhanceError) {
                throw new Error(`${options.enhanceError}: ${error.message}`);
            }
            // Return default value if specified
            if (options.defaultValue !== undefined) {
                return options.defaultValue;
            }
            // Re-throw original error
            throw error;
        }
    };
};
/**
 * Express middleware for request error handling
 * @param {Function} handler - Express handler function
 * @param {string} operationName - Name of the operation for logging
 * @param {Object} monitoring - Monitoring instance
 * @returns {Function} - Wrapped Express handler
 */
export const withRequestErrorHandling = (handler, operationName = 'unknown', monitoring = null) => {
    return async (req, res) => {
        const context = {
            operation: operationName,
            method: req.method,
            url: req.url,
            userAgent: req.get('User-Agent'),
            ip: req.ip,
            timestamp: new Date().toISOString()
        };
        try {
            await handler(req, res);
        }
        catch (error) {
            // Enhanced error logging with monitoring integration
            logError(operationName, error, context, monitoring);
            // Send error response
            res.status(500).json({
                status: 'ERROR',
                error: error.message,
                timestamp: new Date().toISOString()
            });
        }
    };
};
/**
 * Class method decorator for error handling
 * @param {string} operationName - Name of the operation for logging
 * @param {Object} options - Additional options
 * @param {Object} monitoring - Monitoring instance
 * @returns {Function} - Decorator function
 */
export const withMethodErrorHandling = (operationName = 'unknown', options = {}, monitoring = null) => {
    return (target, propertyKey, descriptor) => {
        const originalMethod = descriptor.value;
        descriptor.value = async function (...args) {
            // Automatically extract context from method parameters
            const autoContext = extractContextFromArgs(originalMethod, args);
            const context = {
                operation: operationName,
                className: this.constructor.name,
                methodName: propertyKey,
                ...autoContext,
                timestamp: new Date().toISOString()
            };
            try {
                const result = await originalMethod.apply(this, args);
                return result;
            }
            catch (error) {
                // Enhanced error logging with monitoring integration
                logError(operationName, error, context, monitoring);
                if (options.enhanceError) {
                    throw new Error(`${options.enhanceError}: ${error.message}`);
                }
                if (options.defaultValue !== undefined) {
                    return options.defaultValue;
                }
                throw error;
            }
        };
        return descriptor;
    };
};
/**
 * Utility for creating context objects (kept for backward compatibility)
 * @param {string} operation - Operation name
 * @param {Object} additionalContext - Additional context data
 * @returns {Object} - Context object
 */
export const createContext = (operation, additionalContext = {}) => ({
    operation,
    ...additionalContext,
    timestamp: new Date().toISOString()
});
/**
 * Error types for different scenarios
 */
export const ErrorTypes = {
    VALIDATION: 'VALIDATION_ERROR',
    DATABASE: 'DATABASE_ERROR',
    CACHE: 'CACHE_ERROR',
    NETWORK: 'NETWORK_ERROR',
    AUTH: 'AUTH_ERROR',
    BUSINESS: 'BUSINESS_ERROR'
};
/**
 * Enhanced error with type and context
 */
export class EnhancedError extends Error {
    constructor(message, type = ErrorTypes.BUSINESS, context = {}) {
        super(message);
        this.name = 'EnhancedError';
        this.type = type;
        this.context = context;
        this.timestamp = new Date().toISOString();
    }
}
//# sourceMappingURL=tryCatch.js.map