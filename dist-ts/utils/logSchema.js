/**
 * Unified Logging Schema for Sherlock Monitoring System
 * This ensures consistency across all logging components
 */
export const LOG_SCHEMA = {
    // Core identification
    id: 'string', // Unique log identifier
    timestamp: 'string', // ISO timestamp string
    instanceId: 'string', // Instance identifier
    // Request information
    method: 'string', // HTTP method (GET, POST, etc.)
    url: 'string', // Full URL with query params
    path: 'string', // URL path without query params
    query: 'object', // Query parameters object
    // Response information
    statusCode: 'number', // HTTP status code
    responseTime: 'number', // Response time in milliseconds
    size: 'number', // Response size in bytes
    // Client information
    ip: 'string', // Client IP address
    userAgent: 'string', // User agent string
    // Headers and body
    headers: 'object', // Request headers (sanitized)
    requestBody: 'object', // Request body (sanitized)
    responseBody: 'mixed', // Response body (sanitized)
    // Logging metadata
    level: 'string', // Log level: 'error', 'warn', 'info', 'success'
    // Optional fields
    error: 'object', // Error information if applicable
    persistent: 'boolean' // Whether log is persisted
};
/**
 * Standardize a log entry to match the unified schema
 * Removes any duplicate/legacy fields and ensures consistent structure
 */
export function standardizeLogEntry(logEntry) {
    if (!logEntry) {
        throw new Error('Log entry is required');
    }
    // Handle different timestamp formats
    let standardTimestamp = logEntry.timestamp;
    if (logEntry.originalTimestamp) {
        standardTimestamp = logEntry.originalTimestamp;
    }
    else if (logEntry._timestamp) {
        standardTimestamp = logEntry._timestamp;
    }
    else if (logEntry.createdAt) {
        standardTimestamp = logEntry.createdAt;
    }
    else if (logEntry.created_at) {
        standardTimestamp = logEntry.created_at;
    }
    // Handle different instanceId formats
    let standardInstanceId = logEntry.instanceId;
    if (!standardInstanceId && logEntry.instance_id) {
        standardInstanceId = logEntry.instance_id;
    }
    else if (!standardInstanceId && logEntry.instanceID) {
        standardInstanceId = logEntry.instanceID;
    }
    else if (!standardInstanceId && logEntry.instance) {
        standardInstanceId = logEntry.instance;
    }
    // Ensure timestamp is a string (ISO format)
    if (standardTimestamp instanceof Date) {
        standardTimestamp = standardTimestamp.toISOString();
    }
    else if (typeof standardTimestamp !== 'string') {
        standardTimestamp = new Date().toISOString();
    }
    return {
        // Core identification
        id: logEntry.id,
        timestamp: standardTimestamp,
        instanceId: standardInstanceId,
        // Request information
        method: logEntry.method,
        url: logEntry.url,
        path: logEntry.path,
        query: logEntry.query || {},
        // Response information
        statusCode: logEntry.statusCode,
        responseTime: logEntry.responseTime,
        size: logEntry.size || 0,
        // Client information
        ip: logEntry.ip,
        userAgent: logEntry.userAgent,
        // Headers and body
        headers: logEntry.headers || {},
        requestBody: logEntry.requestBody,
        responseBody: logEntry.responseBody,
        // Logging metadata
        level: logEntry.level,
        // Optional fields
        error: logEntry.error,
        persistent: logEntry.persistent
    };
}
/**
 * Database field mapping for different database types
 * Maps standardized field names to database-specific column names
 */
export const DATABASE_FIELD_MAPPING = {
    mongodb: {
        // MongoDB uses the standard field names directly
        id: 'id',
        timestamp: 'timestamp',
        instanceId: 'instanceId',
        method: 'method',
        url: 'url',
        path: 'path',
        statusCode: 'statusCode',
        responseTime: 'responseTime',
        ip: 'ip',
        userAgent: 'userAgent',
        level: 'level'
    },
    postgresql: {
        // PostgreSQL uses snake_case
        id: 'log_id',
        timestamp: 'timestamp',
        instanceId: 'instance_id',
        method: 'method',
        url: 'url',
        path: 'path',
        statusCode: 'status_code',
        responseTime: 'response_time',
        ip: 'ip',
        userAgent: 'user_agent',
        level: 'level'
    },
    sqlite: {
        // SQLite uses snake_case similar to PostgreSQL
        id: 'log_id',
        timestamp: 'timestamp',
        instanceId: 'instance_id',
        method: 'method',
        url: 'url',
        path: 'path',
        statusCode: 'status_code',
        responseTime: 'response_time',
        ip: 'ip',
        userAgent: 'user_agent',
        level: 'level'
    }
};
/**
 * Convert standardized log entry to database format
 */
export function convertToDatabase(logEntry, databaseType = 'mongodb') {
    const mapping = DATABASE_FIELD_MAPPING[databaseType];
    if (!mapping) {
        throw new Error(`Unsupported database type: ${databaseType}`);
    }
    const standardized = standardizeLogEntry(logEntry);
    const converted = {};
    // Map standard fields to database fields
    Object.keys(LOG_SCHEMA).forEach(standardField => {
        const dbField = mapping[standardField] || standardField;
        if (standardized[standardField] !== undefined) {
            converted[dbField] = standardized[standardField];
        }
    });
    return converted;
}
/**
 * Convert database format back to standardized format
 */
export function convertFromDatabase(dbEntry, databaseType = 'mongodb') {
    const mapping = DATABASE_FIELD_MAPPING[databaseType];
    if (!mapping) {
        throw new Error(`Unsupported database type: ${databaseType}`);
    }
    const converted = {};
    // Reverse mapping: database fields to standard fields
    const reverseMapping = Object.entries(mapping).reduce((acc, [standard, db]) => {
        acc[db] = standard;
        return acc;
    }, {});
    Object.keys(dbEntry).forEach(dbField => {
        const standardField = reverseMapping[dbField] || dbField;
        converted[standardField] = dbEntry[dbField];
    });
    return standardizeLogEntry(converted);
}
export default {
    LOG_SCHEMA,
    standardizeLogEntry,
    DATABASE_FIELD_MAPPING,
    convertToDatabase,
    convertFromDatabase
};
//# sourceMappingURL=logSchema.js.map