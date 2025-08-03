// Dynamic API configuration that fetches routes from backend
class MonitoringAPI {
  constructor() {
    this.config = null;
    this.baseUrl = null;
    this.routes = null;
  }

  // Initialize configuration by fetching from backend
  async initialize() {
    try {
      // Try to get configuration from the current backend
      const response = await fetch('/monitoring/config');
      if (response.ok) {
        this.config = await response.json();
        this.baseUrl = this.config.baseUrl || '/monitoring';
        this.routes = this.config.routes || {};
        console.log('✅ Dynamic monitoring config loaded:', this.config);
        return;
      } else {
        console.warn(`⚠️ Config endpoint returned ${response.status}, using fallback`);
      }
    } catch (error) {
      console.log('⚠️ Could not fetch dynamic config, using fallback:', error.message);
    }

    // Fallback configuration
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
    console.log('📋 Using fallback monitoring configuration');
  }

  // Get the full URL for an endpoint
  getUrl(endpoint) {
    if (!this.baseUrl) {
      console.warn('⚠️ API not initialized, using default URL');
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

  async getLogs(params = {}) {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value);
      }
    });

    const query = searchParams.toString();
    const endpoint = query ? `${this.routes.logs}?${query}` : this.routes.logs;
    
    return this.request(endpoint);
  }

  async getLogById(id) {
    return this.request(`${this.routes.logs}/${id}`);
  }

  async getMetrics(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `${this.routes.metrics}?${query}` : this.routes.metrics;
    return this.request(endpoint);
  }

  async getHealth() {
    return this.request(this.routes.health);
  }

  async exportLogs(format = 'json') {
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
    return this.request(this.routes.logs, {
      method: 'DELETE',
    });
  }

  async getRouteAnalytics(limit = 20) {
    return this.request(`${this.routes.analytics.routes}?limit=${limit}`);
  }

  async getErrorAnalytics() {
    return this.request(this.routes.analytics.errors);
  }

  // Create an EventSource for real-time log streaming
  createLogStream() {
    try {
      if (!this.routes.stream) {
        console.warn('⚠️ Stream route not configured, using fallback');
        return new EventSource(this.getUrl('/stream'));
      }
      return new EventSource(this.getUrl(this.routes.stream));
    } catch (error) {
      console.error('❌ Failed to create log stream:', error);
      // Return a dummy EventSource that doesn't connect
      return new EventSource('data:,'); // Empty data URL
    }
  }

  // Console logs methods
  async getConsoleLogs(limit = 1000) {
    return this.request(`${this.routes.console}?limit=${limit}`);
  }

  async clearConsoleLogs() {
    return this.request(this.routes.console, {
      method: 'DELETE',
    });
  }

  // Create an EventSource for real-time console log streaming
  createConsoleStream() {
    try {
      if (!this.routes.consoleStream) {
        console.warn('⚠️ Console stream route not configured, using fallback');
        return new EventSource(this.getUrl('/console-stream'));
      }
      return new EventSource(this.getUrl(this.routes.consoleStream));
    } catch (error) {
      console.error('❌ Failed to create console stream:', error);
      // Return a dummy EventSource that doesn't connect
      return new EventSource('data:,'); // Empty data URL
    }
  }

  // Route-specific methods for RouteDebugger
  async getRouteDebugInfo(route) {
    return this.request(`${this.routes.debug.route}?route=${encodeURIComponent(route)}`);
  }

  async getRouteLogs(route, params = {}) {
    const searchParams = new URLSearchParams({
      route: route,
      includeConsoleLogs: 'true', // Include console logs for route debugging
      ...params
    });
    return this.request(`${this.routes.logs}?${searchParams.toString()}`);
  }

  async getRoutePerformance(route) {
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

  // Get available instances for Level 3 monitoring
  async getInstances() {
    return this.request(this.routes.instances || '/instances');
  }
}

export const monitoringApi = new MonitoringAPI(); 