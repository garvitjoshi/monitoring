import { v4 as uuidv4 } from 'uuid';
import { standardizeLogEntry } from '../utils/logSchema.js';

/**
 * Check if the request should be logged (only log backend application routes)
 */
function shouldLogRequest(req, config = {}) {
  const path = req.originalUrl || req.path || req.url;
  
  // Skip static assets and frontend resources
  const skipPatterns = [
    /\.(js|css|map|ico|png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot)$/i,
    /^\/static\//,
    /^\/assets\//,
    /^\/favicon/,
    /\.(json|xml|txt)$/i,
    /\/dashboard$/,
    /\/dashboard\//,
    /^\/monitoring\/dashboard/,
    /^\/monitoring\/static/,
    /^\/monitoring\/favicon/,
    /\.well-known/
  ];
  
  // Skip monitoring service's own API routes
  const monitoringApiPatterns = [
    /^\/monitoring\/api\/logs/,
    /^\/monitoring\/api\/console-logs/,
    /^\/monitoring\/api\/console-stream/,
    /^\/monitoring\/api\/metrics/,
    /^\/monitoring\/api\/health/,
    /^\/monitoring\/api\/analytics/,
    /^\/monitoring\/api\/export/,
    /^\/monitoring\/api\/stream/,
    /^\/monitoring\/$/,
    /^\/monitoring$/,
    /^\/monitoring\//  // Skip ALL monitoring routes
  ];
  
  // Check if it's a static asset or frontend resource
  if (skipPatterns.some(pattern => pattern.test(path))) {
    return false;
  }
  
  // Check if it's a monitoring service route
  if (monitoringApiPatterns.some(pattern => pattern.test(path))) {
    return false;
  }
  
  // Track all APIs by default, unless excluded
  console.log('🔍 [Middleware] Checking path:', path);
  
  // If excludeApiPatterns is configured, exclude those patterns
  if (config.excludeApiPatterns && config.excludeApiPatterns.length > 0) {
    console.log('🔍 [Middleware] Exclude patterns:', config.excludeApiPatterns);
    
    const shouldExclude = config.excludeApiPatterns.some(pattern => {
      // Convert string pattern to regex if it contains regex syntax
      if (pattern.includes('.*') || pattern.includes('.*')) {
        const regex = new RegExp(pattern);
        const matches = regex.test(path);
        console.log('🔍 [Middleware] Exclude regex pattern:', pattern, 'matches:', matches);
        return matches;
      }
      // Simple string matching
      const matches = path.startsWith(pattern);
      console.log('🔍 [Middleware] Exclude string pattern:', pattern, 'matches:', matches);
      return matches;
    });
    
    console.log('🔍 [Middleware] Should exclude:', shouldExclude);
    
    if (shouldExclude) {
      console.log('🔍 [Middleware] Skipping request - in exclude patterns');
      return false;
    }
  }
  
  // If no specific patterns configured, use default backend route patterns
  if (!config.trackApiPatterns || config.trackApiPatterns.length === 0) {
    // Log actual backend application routes
    // Include common API patterns and health checks
    const backendRoutePatterns = [
      /^\/api\//,  // Log all /api/* routes
      /^\/health$/,  // Log health check routes
      /^\/status$/,  // Log status routes
      /^\/ping$/,  // Log ping routes
      /^\/v\d+\//,  // Log versioned API routes
      /^\/auth\//,  // Log authentication routes
      /^\/users\//,  // Log user routes
      /^\/data\//,  // Log data routes
      /^\/search\//,  // Log search routes
      /^\/cache\//,  // Log cache routes
      /^\/update/,  // Log update routes
      /^\/admin\//,  // Log admin routes
      /^\/public\//,  // Log public routes
      /^\/private\//,  // Log private routes
      /^\/internal\//,  // Log internal routes
      /^\/external\//,  // Log external routes
      /^\/webhook\//,  // Log webhook routes
      /^\/callback\//,  // Log callback routes
      /^\/oauth\//,  // Log OAuth routes
      /^\/graphql/,  // Log GraphQL routes
      /^\/rest\//,  // Log REST routes
      /^\/graphql$/,  // Log GraphQL endpoint
      /^\/api$/,  // Log API root
      /^\/$/,  // Log root endpoint (but not monitoring root)
    ];
    
    return backendRoutePatterns.some(pattern => pattern.test(path));
  }
  
  return true;
}

/**
 * Monitoring middleware that captures request/response data
 */
export function monitoringMiddleware(logStore, config) {
  console.log('🔍 [Middleware] FUNCTION CALLED!');
  // Log the API tracking configuration
  console.log('🔍 [Middleware] Initializing with config:', {
    excludeApiPatterns: config.excludeApiPatterns,
    hasLogStore: !!logStore
  });
  
  if (config.excludeApiPatterns && config.excludeApiPatterns.length > 0) {
    console.log('🎯 [Monitoring] API Exclusion Configuration:');
    console.log('   🚫 Exclude Patterns:', config.excludeApiPatterns);
  } else {
    console.log('🎯 [Monitoring] Tracking all APIs (no exclusions)');
  }
  
  return (req, res, next) => {
    const requestId = uuidv4();
    const startTime = Date.now();
    
    // Skip logging for frontend static assets and monitoring routes
    if (!shouldLogRequest(req, config)) {
      return next();
    }
    
    // Add request ID to request object
    req.requestId = requestId;
    
    // Capture original response methods
    const originalSend = res.send;
    const originalJson = res.json;
    const originalEnd = res.end;
    
    let responseBody = null;
    let responseLogged = false;
    
    // Helper function to convert response data to readable format
    function parseResponseBody(data) {
      if (!data) return null;
      
      // If it's already an object, return as-is
      if (typeof data === 'object' && !Buffer.isBuffer(data)) {
        return data;
      }
      
      // Convert Buffer to string
      let stringData = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
      
      // Try to parse as JSON
      try {
        return JSON.parse(stringData);
      } catch (e) {
        // If not JSON, return as string
        return stringData;
      }
    }

    // CRITICAL FIX: Prevent duplicate logging with a single response handler
    let logTimeoutId = null;
    
    const scheduleLogging = () => {
      if (responseLogged) return; // Already logged
      
      // Clear any existing timeout to prevent multiple logs
      if (logTimeoutId) {
        clearTimeout(logTimeoutId);
      }
      
      // Schedule logging with a short delay to capture final response state
      logTimeoutId = setTimeout(() => {
        if (!responseLogged) {
          console.log(`📝 [Middleware] Logging request ${requestId.substring(0, 8)} - ${req.method} ${req.originalUrl || req.url}`);
          logRequest();
          responseLogged = true;
        }
      }, 10); // Very short delay to ensure response is complete
    };

    // CORS-safe response method overriding - capture data AFTER original method completes
    res.send = function(body) {
      if (!responseLogged) {
        responseBody = parseResponseBody(body);
      }
      // Call original method first to ensure CORS headers are set properly
      const result = originalSend.call(this, body);
      // Schedule logging (only one will execute due to timeout clearing)
      scheduleLogging();
      return result;
    };
    
    res.json = function(obj) {
      if (!responseLogged) {
        responseBody = obj; // JSON objects are already in the right format
      }
      // Call original method first to ensure CORS headers are set properly
      const result = originalJson.call(this, obj);
      // Schedule logging (only one will execute due to timeout clearing)
      scheduleLogging();
      return result;
    };
    
    res.end = function(chunk, encoding) {
      if (!responseLogged && chunk) {
        responseBody = parseResponseBody(chunk);
      }
      // Call original method first to ensure CORS headers are set properly
      const result = originalEnd.call(this, chunk, encoding);
      // Schedule logging (only one will execute due to timeout clearing)
      scheduleLogging();
      return result;
    };
    
    function logRequest() {
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Create standardized log entry
      const rawLogEntry = {
        id: requestId,
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl || req.url, // Use originalUrl to capture full path
        path: req.originalUrl || req.path, // Use originalUrl to capture full path  
        query: req.query,
        headers: sanitizeHeaders(req.headers),
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        statusCode: res.statusCode,
        responseTime: duration,
        requestBody: sanitizeBody(req.body),
        responseBody: sanitizeResponse(responseBody),
        size: parseInt(res.get('content-length')) || 0,
        level: getLogLevel(res.statusCode)
      };
      
      // Apply standardized schema
      const standardizedLogEntry = standardizeLogEntry(rawLogEntry);
      
      logStore.addLog(standardizedLogEntry);
    }
    
    // Handle errors
    res.on('error', (error) => {
      const logEntry = {
        id: requestId,
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        path: req.path,
        statusCode: 500,
        responseTime: Date.now() - startTime,
        level: 'error',
        error: {
          message: error.message,
          stack: error.stack
        }
      };
      
      logStore.addLog(logEntry);
    });
    
    next();
  };
}

function sanitizeHeaders(headers) {
  const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
  const sanitized = { ...headers };
  
  sensitiveHeaders.forEach(header => {
    if (sanitized[header]) {
      sanitized[header] = '[REDACTED]';
    }
  });
  
  return sanitized;
}

function sanitizeBody(body) {
  if (!body) return null;
  
  const sensitiveFields = ['password', 'token', 'secret', 'key'];
  const sanitized = JSON.parse(JSON.stringify(body));
  
  function redactSensitive(obj) {
    if (typeof obj === 'object' && obj !== null) {
      for (const key in obj) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          obj[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object') {
          redactSensitive(obj[key]);
        }
      }
    }
  }
  
  redactSensitive(sanitized);
  return sanitized;
}

function sanitizeResponse(response) {
  if (!response) return null;
  
  // Limit response size for storage
  const maxSize = 10000; // 10KB
  let sanitized = response;
  
  if (typeof response === 'string' && response.length > maxSize) {
    sanitized = response.substring(0, maxSize) + '... [TRUNCATED]';
  } else if (typeof response === 'object') {
    const stringified = JSON.stringify(response);
    if (stringified.length > maxSize) {
      sanitized = stringified.substring(0, maxSize) + '... [TRUNCATED]';
    }
  }
  
  return sanitized;
}

function getLogLevel(statusCode) {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  if (statusCode >= 300) return 'info';
  return 'success';
} 