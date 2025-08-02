const API_BASE = '/monitoring';

class MonitoringAPI {
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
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
    const endpoint = query ? `/logs?${query}` : '/logs';
    
    return this.request(endpoint);
  }

  async getLogById(id) {
    return this.request(`/logs/${id}`);
  }

  async getMetrics() {
    return this.request('/metrics');
  }

  async getHealth() {
    return this.request('/health');
  }

  async exportLogs(format = 'json') {
    const url = `${API_BASE}/export?format=${format}`;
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
    return this.request('/logs', {
      method: 'DELETE',
    });
  }

  async getRouteAnalytics(limit = 20) {
    return this.request(`/analytics/routes?limit=${limit}`);
  }

  async getErrorAnalytics() {
    return this.request('/analytics/errors');
  }

  // Create an EventSource for real-time log streaming
  createLogStream() {
    return new EventSource(`${API_BASE}/stream`);
  }

  // Console logs methods
  async getConsoleLogs(limit = 1000) {
    return this.request(`/console-logs?limit=${limit}`);
  }

  async clearConsoleLogs() {
    return this.request('/console-logs', {
      method: 'DELETE',
    });
  }

  // Create an EventSource for real-time console log streaming
  createConsoleStream() {
    return new EventSource(`${API_BASE}/console-stream`);
  }

  // Route-specific methods for RouteDebugger
  async getRouteDebugInfo(route) {
    return this.request(`/debug/route?route=${encodeURIComponent(route)}`);
  }

  async getRouteLogs(route, params = {}) {
    const searchParams = new URLSearchParams({
      route: route,
      includeConsoleLogs: 'true', // Include console logs for route debugging
      ...params
    });
    return this.request(`/logs?${searchParams.toString()}`);
  }

  async getRoutePerformance(route) {
    return this.request(`/performance/route?route=${encodeURIComponent(route)}`);
  }
}

export const monitoringApi = new MonitoringAPI(); 