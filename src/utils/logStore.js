import EventEmitter from 'events';

/**
 * In-memory log store with circular buffer
 */
export class LogStore extends EventEmitter {
  constructor(maxLogs = 1000) {
    super();
    this.maxLogs = maxLogs;
    this.logs = [];
    this.metrics = {
      totalRequests: 0,
      totalErrors: 0,
      averageResponseTime: 0,
      requests: {
        GET: 0,
        POST: 0,
        PUT: 0,
        DELETE: 0,
        PATCH: 0,
        OPTIONS: 0,
        HEAD: 0
      },
      statusCodes: {},
      routes: {},
      startTime: new Date().toISOString()
    };
  }

  addLog(logEntry) {
    // Add to logs array
    this.logs.unshift(logEntry);
    
    // Maintain circular buffer
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }
    
    // Update metrics
    this.updateMetrics(logEntry);
    
    // Emit event for real-time updates
    this.emit('newLog', logEntry);
  }

  updateMetrics(logEntry) {
    this.metrics.totalRequests++;
    
    // Count by method
    if (logEntry.method && this.metrics.requests.hasOwnProperty(logEntry.method)) {
      this.metrics.requests[logEntry.method]++;
    }
    
    // Count by status code
    const statusCode = logEntry.statusCode?.toString();
    if (statusCode) {
      this.metrics.statusCodes[statusCode] = (this.metrics.statusCodes[statusCode] || 0) + 1;
    }
    
    // Count by route
    const route = logEntry.path || logEntry.url;
    if (route) {
      this.metrics.routes[route] = (this.metrics.routes[route] || 0) + 1;
    }
    
    // Count errors
    if (logEntry.statusCode >= 400) {
      this.metrics.totalErrors++;
    }
    
    // Update average response time
    if (logEntry.responseTime) {
      const currentAvg = this.metrics.averageResponseTime;
      const count = this.metrics.totalRequests;
      this.metrics.averageResponseTime = ((currentAvg * (count - 1)) + logEntry.responseTime) / count;
    }
  }

  getLogs(options = {}) {
    const {
      limit = 50,
      offset = 0,
      level,
      method,
      status,
      search,
      startDate,
      endDate,
      route,
      sortBy = 'timestamp',
      sortOrder = 'desc'
    } = options;

    // Debug logging (disabled)
    // console.log('🔍 [LogStore] Filtering logs with options:', options);

    let filteredLogs = [...this.logs];

    // Apply filters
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
      filteredLogs = filteredLogs.filter(log => 
        log.url?.toLowerCase().includes(searchLower) ||
        log.path?.toLowerCase().includes(searchLower) ||
        log.userAgent?.toLowerCase().includes(searchLower) ||
        log.ip?.includes(search) ||
        log.id?.includes(search)
      );
    }

    if (route) {
      filteredLogs = filteredLogs.filter(log => 
        log.path === route || log.url === route || log.route === route
      );
    }

    if (startDate) {
      const start = new Date(startDate);
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= start);
    }

    if (endDate) {
      const end = new Date(endDate);
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= end);
    }

    // Sort logs
    
    filteredLogs.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      // Handle different data types
      if (sortBy === 'timestamp') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else if (sortBy === 'statusCode' || sortBy === 'responseTime') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else if (typeof aVal === 'string' && typeof bVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      // Proper sorting logic
      if (sortOrder === 'desc') {
        if (bVal > aVal) return 1;
        if (bVal < aVal) return -1;
        return 0;
      } else {
        if (aVal > bVal) return 1;
        if (aVal < bVal) return -1;
        return 0;
      }
    });

    // Apply pagination
    const total = filteredLogs.length;
    const paginatedLogs = filteredLogs.slice(offset, offset + limit);

    return {
      logs: paginatedLogs,
      total,
      offset,
      limit,
      hasMore: offset + limit < total
    };
  }

  getLogById(id) {
    return this.logs.find(log => log.id === id);
  }

  getMetrics() {
    const memoryUsage = process.memoryUsage();
    
    // Use process information passed from sherlock-BE if available
    let heapLimit = memoryUsage.heapLimit;
    
    // If heapLimit is not available or is 0, try to get it from process info
    if (!heapLimit || heapLimit === 0) {
      // Check if we have process info from sherlock-BE
      if (this.config.processInfo && this.config.processInfo.heapLimit) {
        heapLimit = this.config.processInfo.heapLimit;
      } else {
        // Fallback to checking V8 flags
        const v8Flags = process.execArgv || [];
        const maxOldSpaceSize = v8Flags.find(arg => arg.includes('--max-old-space-size'));
        
        if (maxOldSpaceSize) {
          const sizeMatch = maxOldSpaceSize.match(/--max-old-space-size=(\d+)/);
          if (sizeMatch) {
            heapLimit = parseInt(sizeMatch[1]) * 1024 * 1024; // Convert MB to bytes
          }
        }
        
        // If still not found, use 8GB default
        if (!heapLimit || heapLimit === 0) {
          heapLimit = 8 * 1024 * 1024 * 1024; // 8GB in bytes
        }
      }
    }
    
    return {
      ...this.metrics,
      uptime: Date.now() - new Date(this.metrics.startTime).getTime(),
      memoryUsage: {
        ...memoryUsage,
        heapLimit: heapLimit,
        heapUtilization: (memoryUsage.heapUsed / heapLimit * 100).toFixed(1)
      },
      topRoutes: this.getTopRoutes(),
      errorRate: this.metrics.totalRequests > 0 ? 
        (this.metrics.totalErrors / this.metrics.totalRequests * 100).toFixed(2) : 0
    };
  }

  getTopRoutes(limit = 10) {
    return Object.entries(this.metrics.routes)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([route, count]) => ({ route, count }));
  }

  clearLogs() {
    this.logs = [];
    this.metrics = {
      totalRequests: 0,
      totalErrors: 0,
      averageResponseTime: 0,
      requests: {
        GET: 0,
        POST: 0,
        PUT: 0,
        DELETE: 0,
        PATCH: 0,
        OPTIONS: 0,
        HEAD: 0
      },
      statusCodes: {},
      routes: {},
      startTime: new Date().toISOString()
    };
    this.emit('logsCleared');
  }

  exportLogs(format = 'json') {
    if (format === 'json') {
      return JSON.stringify(this.logs, null, 2);
    } else if (format === 'csv') {
      return this.exportToCsv();
    }
    throw new Error(`Unsupported export format: ${format}`);
  }

  exportToCsv() {
    if (this.logs.length === 0) return '';
    
    const headers = ['timestamp', 'method', 'url', 'statusCode', 'responseTime', 'ip', 'userAgent'];
    const csvRows = [headers.join(',')];
    
    this.logs.forEach(log => {
      const row = headers.map(header => {
        const value = log[header] || '';
        return `"${String(value).replace(/"/g, '""')}"`;
      });
      csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
  }
} 