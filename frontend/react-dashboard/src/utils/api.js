// Dynamic API configuration that fetches routes from backend
class MonitoringAPI {
  constructor() {
    this.config = null;
    this.baseUrl = null;
    this.routes = null;
  }

  // Initialize configuration by fetching from backend
  async initialize() {
    let retries = 0;
    const maxRetries = 3;
    
    while (retries < maxRetries) {
      try {
        // Initializing API configuration...
        
        // Try to get configuration from the current backend
        const response = await fetch('/monitoring/config');
        if (response.ok) {
          this.config = await response.json();
          this.baseUrl = this.config.baseUrl || '/monitoring';
          this.routes = this.config.routes || {};
          console.log('✅ API initialized with routes:', this.routes);
          return;
        } else {
          console.log('❌ Config endpoint returned error:', response.status);
        }
      } catch (error) {
        console.log('❌ Could not fetch dynamic config:', error.message);
      }
      
      retries++;
      if (retries < maxRetries) {
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 1000 * retries));
      }
    }

    // Fallback configuration after all retries failed
    console.log('⚠️ Using fallback monitoring configuration');
    this.baseUrl = '/monitoring';
    this.routes = {
      health: '/health',
      logs: '/logs',
      metrics: '/metrics',
      console: '/console-logs',
      stream: '/stream',
      consoleStream: '/console-stream',
      export: '/export',
      instances: '/instances',
      analytics: {
        routes: '/analytics/routes',
        errors: '/analytics/errors'
      },
      debug: {
        route: '/debug/route',
        performance: '/performance/route'
      }
    };
    console.log('✅ Fallback routes configured:', this.routes);
  }

  // Get the full URL for an endpoint
  getUrl(endpoint) {
    if (!this.baseUrl) {
              // API not initialized, using default URL
      return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    }
    // Ensure endpoint starts with / and baseUrl doesn't end with /
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const cleanBaseUrl = this.baseUrl.endsWith('/') ? this.baseUrl.slice(0, -1) : this.baseUrl;
    return `${cleanBaseUrl}${cleanEndpoint}`;
  }

  async request(endpoint, options = {}) {
    const url = this.getUrl(endpoint);
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getLogs(params = {}, customEndpoint = null) {
    if (!this.routes || !this.routes.logs) {
      // Logs route not configured, returning empty result
      return { logs: [], total: 0 };
    }
    
    const endpoint = customEndpoint || this.routes.logs;
    const queryParams = new URLSearchParams();
    
    // Add all parameters to query string
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value);
      }
    });
    
    const url = queryParams.toString() ? `${endpoint}?${queryParams.toString()}` : endpoint;
    
    try {
      return await this.request(url);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      return { logs: [], total: 0, error: error.message };
    }
  }

  async getLogById(id) {
    if (!this.routes || !this.routes.logs) {
      // Logs route not configured, returning empty result
      return null;
    }
    return this.request(`${this.routes.logs}/${id}`);
  }

  async getMetrics(params = {}) {
    if (!this.routes || !this.routes.metrics) {
      // Metrics route not configured, returning empty result
      return { totalRequests: 0, totalErrors: 0, averageResponseTime: 0 };
    }
    
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `${this.routes.metrics}?${query}` : this.routes.metrics;
    return this.request(endpoint);
  }

  async getHealth() {
    if (!this.routes || !this.routes.health) {
      // Health route not configured, returning default health
      return { status: 'healthy', timestamp: new Date().toISOString() };
    }
    return this.request(this.routes.health);
  }

  async exportLogs(format = 'json') {
    if (!this.routes || !this.routes.export) {
      // Export route not configured, returning empty result
      return format === 'csv' ? '' : { logs: [] };
    }
    
    const url = this.getUrl(`${this.routes.export}?format=${format}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Export failed: ${response.status} ${response.statusText}`);
    }

    if (format === 'csv') {
      return response.text();
    }
    return response.json();
  }

  async clearLogs() {
    if (!this.routes || !this.routes.logs) {
      // Logs route not configured, cannot clear logs
      return { success: false, message: 'Logs route not configured' };
    }
    return this.request(this.routes.logs, {
      method: 'DELETE',
    });
  }

  async getRouteAnalytics(limit = 20) {
    if (!this.routes || !this.routes.analytics || !this.routes.analytics.routes) {
      // Analytics routes not configured, returning empty result
      return { routes: [] };
    }
    return this.request(`${this.routes.analytics.routes}?limit=${limit}`);
  }

  async getErrorAnalytics() {
    if (!this.routes || !this.routes.analytics || !this.routes.analytics.errors) {
      // Analytics errors not configured, returning empty result
      return { errors: [] };
    }
    return this.request(this.routes.analytics.errors);
  }

  // Create an EventSource for real-time log streaming
  createLogStream() {
    try {
      if (!this.routes.stream) {
        console.log('⚠️ Stream route not configured, using fallback');
        return new EventSource(this.getUrl('/stream'));
      }
      const url = this.getUrl(this.routes.stream);
      console.log('🔌 Creating log stream with URL:', url);
      return new EventSource(url);
    } catch (error) {
      console.error('❌ Failed to create log stream:', error);
      // Return a dummy EventSource that doesn't connect
      return new EventSource('data:,'); // Empty data URL
    }
  }

  // Console logs methods
  async getConsoleLogs(limit = 1000) {
    if (!this.routes || !this.routes.console) {
      // Console logs route not configured, returning empty result
      return { logs: [] };
    }
    return this.request(`${this.routes.console}?limit=${limit}`);
  }

  async clearConsoleLogs() {
    if (!this.routes || !this.routes.console) {
      // Console logs route not configured, cannot clear logs
      return { success: false, message: 'Console logs route not configured' };
    }
    return this.request(this.routes.console, {
      method: 'DELETE',
    });
  }

  // Create an EventSource for real-time console log streaming
  createConsoleStream() {
    try {
      if (!this.routes.consoleStream) {
        console.log('⚠️ Console stream route not configured, using fallback');
        return new EventSource(this.getUrl('/console-stream'));
      }
      const url = this.getUrl(this.routes.consoleStream);
      console.log('🔌 Creating console stream with URL:', url);
      return new EventSource(url);
    } catch (error) {
      console.error('❌ Failed to create console stream:', error);
      // Return a dummy EventSource that doesn't connect
      return new EventSource('data:,'); // Empty data URL
    }
  }

  // Route-specific methods for RouteDebugger
  async getRouteDebugInfo(route) {
    if (!this.routes || !this.routes.debug || !this.routes.debug.route) {
      // Debug route not configured, returning empty result
      return { route: route, info: {} };
    }
    return this.request(`${this.routes.debug.route}?route=${encodeURIComponent(route)}`);
  }

  async getRouteLogs(route, params = {}) {
    if (!this.routes || !this.routes.logs) {
      // Logs route not configured, returning empty result
      return { logs: [], total: 0 };
    }
    
    const searchParams = new URLSearchParams({
      route: route,
      includeConsoleLogs: 'true', // Include console logs for route debugging
      ...params
    });
    return this.request(`${this.routes.logs}?${searchParams.toString()}`);
  }

  async getRoutePerformance(route) {
    if (!this.routes || !this.routes.debug || !this.routes.debug.performance) {
      // Debug performance route not configured, returning empty result
      return { route: route, performance: {} };
    }
    return this.request(`${this.routes.debug.performance}?route=${encodeURIComponent(route)}`);
  }

  // Get current configuration
  getConfig() {
    return {
      baseUrl: this.baseUrl,
      routes: this.routes,
      config: this.config
    };
  }

  // Check if API is ready
  isReady() {
    const ready = this.routes && Object.keys(this.routes).length > 0;
    if (!ready) {
      console.log('⚠️ API not ready - routes:', this.routes);
    }
    return ready;
  }

  // Get available instances for Level 3 monitoring
  async getInstances() {
    return this.request(this.routes.instances || '/instances');
  }
}

export const monitoringApi = new MonitoringAPI(); 