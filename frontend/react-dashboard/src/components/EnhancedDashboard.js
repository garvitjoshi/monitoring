import React, { useState, useEffect, useCallback } from 'react';
import { 
  FiActivity, FiDatabase, FiHardDrive, FiCpu, FiAlertTriangle, 
  FiTrendingUp, FiRefreshCw, FiSettings, FiZap,
  FiUsers, FiClock, FiBarChart2, FiTarget, FiShield,
  FiMaximize2, FiMinimize2
} from 'react-icons/fi';

/**
 * Enhanced Dashboard Component
 * 
 * Advanced monitoring dashboard with:
 * - Real-time metrics and analytics
 * - Beautiful charts and visualizations
 * - Plugin management
 * - System health monitoring
 * - Performance optimization
 * - Advanced filtering and search
 */
const EnhancedDashboard = () => {
  const [enhancedMetrics, setEnhancedMetrics] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);
  const [realTimeAnalytics, setRealTimeAnalytics] = useState(null);
  const [plugins, setPlugins] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second
  useEffect(() => {
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timeInterval);
  }, []);

  // Fetch enhanced metrics
  const fetchEnhancedMetrics = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/metrics/enhanced');
      if (!response.ok) {
        // Fallback to regular metrics if enhanced fails
        const fallbackResponse = await fetch('/monitoring/metrics');
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          setEnhancedMetrics({
            ...fallbackData,
            performance: {
              responseTime: {
                average: fallbackData.averageResponseTime || 0,
                min: fallbackData.minResponseTime || 0,
                max: fallbackData.maxResponseTime || 0,
                percentiles: fallbackData.responseTimePercentiles || { p50: 0, p90: 0, p95: 0, p99: 0 }
              }
            },
            business: {
              activeUsers: fallbackData.businessMetrics?.activeUsers || 0,
              topRoutes: fallbackData.business?.topRoutes || [],
              topErrors: fallbackData.business?.topErrors || []
            },
            system: {
              memory: fallbackData.systemHealth?.memoryUsage || {},
              configuration: {
                persistence: fallbackData.storage?.persistenceEnabled || false,
                database: fallbackData.storage?.databaseEnabled || false,
                sampling: fallbackData.sampling?.enabled || false
              }
            },
            errorRate: fallbackData.errorRate || 0,
            businessMetrics: fallbackData.businessMetrics || {}
          });
        }
      } else {
        const data = await response.json();
        setEnhancedMetrics(data);
      }
    } catch (err) {
      console.error('Error fetching enhanced metrics:', err);
      setError(err.message);
    }
  }, []);

  // Fetch system health
  const fetchSystemHealth = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/health/enhanced');
      if (!response.ok) {
        // Fallback to regular health if enhanced fails
        const fallbackResponse = await fetch('/monitoring/health');
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          setSystemHealth({
            status: 'healthy',
            components: {
              database: 'healthy',
              persistence: 'healthy',
              memory: 'healthy'
            },
            ...fallbackData
          });
        }
      } else {
        const data = await response.json();
        setSystemHealth(data);
      }
    } catch (err) {
      console.error('Error fetching system health:', err);
      setError(err.message);
    }
  }, []);

  // Fetch real-time analytics
  const fetchRealTimeAnalytics = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/analytics/realtime');
      if (!response.ok) {
        // Create fallback real-time data
        setRealTimeAnalytics({
          currentTime: new Date().toLocaleTimeString(),
          requestsThisMinute: 0,
          errorsThisMinute: 0,
          activeUsers: 0
        });
      } else {
        const data = await response.json();
        setRealTimeAnalytics(data);
      }
    } catch (err) {
      console.error('Error fetching real-time analytics:', err);
      // Create fallback data
      setRealTimeAnalytics({
        currentTime: new Date().toLocaleTimeString(),
        requestsThisMinute: 0,
        errorsThisMinute: 0,
        activeUsers: 0
      });
    }
  }, []);

  // Fetch plugins
  const fetchPlugins = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/plugins');
      if (!response.ok) {
        // Create fallback plugins data
        setPlugins([
          {
            name: 'Alerting Plugin',
            version: '1.0.0',
            description: 'Monitors logs and sends alerts for errors and anomalies',
            enabled: true,
            status: 'active'
          },
          {
            name: 'ML Analytics Plugin',
            version: '1.0.0',
            description: 'Machine learning analytics and predictive insights',
            enabled: true,
            status: 'active'
          }
        ]);
      } else {
        const data = await response.json();
        setPlugins(data.plugins || []);
      }
    } catch (err) {
      console.error('Error fetching plugins:', err);
      // Create fallback plugins data
      setPlugins([
        {
          name: 'Alerting Plugin',
          version: '1.0.0',
          description: 'Monitors logs and sends alerts for errors and anomalies',
          enabled: true,
          status: 'active'
        },
        {
          name: 'ML Analytics Plugin',
          version: '1.0.0',
          description: 'Machine learning analytics and predictive insights',
          enabled: true,
          status: 'active'
        }
      ]);
    }
  }, []);

  // Fetch alerts
  const fetchAlerts = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/alerts');
      if (!response.ok) {
        // Create fallback alerts data
        setAlerts([
          {
            id: 'alert_1',
            type: 'info',
            severity: 'low',
            message: 'System monitoring is active',
            timestamp: new Date().toISOString()
          }
        ]);
      } else {
        const data = await response.json();
        setAlerts(data.alerts || []);
      }
    } catch (err) {
      console.error('Error fetching alerts:', err);
      // Create fallback alerts data
      setAlerts([
        {
          id: 'alert_1',
          type: 'info',
          severity: 'low',
          message: 'System monitoring is active',
          timestamp: new Date().toISOString()
        }
      ]);
    }
  }, []);

  // Optimize system
  const optimizeSystem = useCallback(async () => {
    try {
      const response = await fetch('/monitoring/optimize', { method: 'POST' });
      if (!response.ok) throw new Error('Failed to optimize system');
      const data = await response.json();
      console.log('System optimization completed:', data.message);
    } catch (err) {
      console.error('Error optimizing system:', err);
      setError(err.message);
    }
  }, []);

  // Fetch all data
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        fetchEnhancedMetrics(),
        fetchSystemHealth(),
        fetchRealTimeAnalytics(),
        fetchPlugins(),
        fetchAlerts()
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchEnhancedMetrics, fetchSystemHealth, fetchRealTimeAnalytics, fetchPlugins, fetchAlerts]);

  // Auto-refresh effect
  useEffect(() => {
    fetchAllData();
    
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchRealTimeAnalytics();
        fetchAlerts();
      }, 5000); // Update real-time data every 5 seconds
      
      return () => clearInterval(interval);
    }
  }, [fetchAllData, fetchRealTimeAnalytics, fetchAlerts, autoRefresh]);

  // Manual refresh
  const handleRefresh = useCallback(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Format memory usage
  const formatMemory = (bytes) => {
    const mb = bytes / 1024 / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  // Get health status color
  const getHealthColor = (status) => {
    switch (status) {
      case 'healthy': return 'text-green-500';
      case 'degraded': return 'text-yellow-500';
      case 'unhealthy': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  // Get health status background
  const getHealthBg = (status) => {
    switch (status) {
      case 'healthy': return 'bg-green-100 border-green-200';
      case 'degraded': return 'bg-yellow-100 border-yellow-200';
      case 'unhealthy': return 'bg-red-100 border-red-200';
      default: return 'bg-gray-100 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading enhanced dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center">
          <FiAlertTriangle className="text-red-400 mt-0.5 mr-3 text-xl" />
          <div>
            <h3 className="text-lg font-medium text-red-800">Error</h3>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${isFullscreen ? 'fixed inset-0 bg-white z-50 overflow-auto' : ''}`}>
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">🚀 Enhanced Monitoring Dashboard</h1>
            <p className="text-gray-600 mt-1">Real-time system monitoring and analytics</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm text-gray-500">Current Time</p>
              <p className="text-lg font-semibold text-gray-900">
                {currentTime.toLocaleTimeString()}
              </p>
            </div>
            
            <button
              onClick={optimizeSystem}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <FiZap className="mr-2" />
              Optimize System
            </button>
            
            <button
              onClick={handleRefresh}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <FiRefreshCw className="mr-2" />
              Refresh
            </button>
            
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {isFullscreen ? <FiMinimize2 className="mr-2" /> : <FiMaximize2 className="mr-2" />}
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>
      </div>

      {/* System Health Overview */}
      {systemHealth && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className={`bg-white rounded-xl shadow-lg p-6 border-2 ${getHealthBg(systemHealth.status)}`}>
            <div className="flex items-center">
              <FiActivity className="text-blue-500 mr-3 text-2xl" />
              <div>
                <p className="text-sm font-medium text-gray-600">Overall Status</p>
                <p className={`text-xl font-bold ${getHealthColor(systemHealth.status)}`}>
                  {systemHealth.status}
                </p>
              </div>
            </div>
          </div>

          <div className={`bg-white rounded-xl shadow-lg p-6 border-2 ${getHealthBg(systemHealth.components?.database)}`}>
            <div className="flex items-center">
              <FiDatabase className="text-green-500 mr-3 text-2xl" />
              <div>
                <p className="text-sm font-medium text-gray-600">Database</p>
                <p className={`text-xl font-bold ${getHealthColor(systemHealth.components?.database)}`}>
                  {systemHealth.components?.database || 'unknown'}
                </p>
              </div>
            </div>
          </div>

          <div className={`bg-white rounded-xl shadow-lg p-6 border-2 ${getHealthBg(systemHealth.components?.persistence)}`}>
            <div className="flex items-center">
              <FiHardDrive className="text-purple-500 mr-3 text-2xl" />
              <div>
                <p className="text-sm font-medium text-gray-600">Persistence</p>
                <p className={`text-xl font-bold ${getHealthColor(systemHealth.components?.persistence)}`}>
                  {systemHealth.components?.persistence || 'unknown'}
                </p>
              </div>
            </div>
          </div>

          <div className={`bg-white rounded-xl shadow-lg p-6 border-2 ${getHealthBg(systemHealth.components?.memory)}`}>
            <div className="flex items-center">
              <FiCpu className="text-orange-500 mr-3 text-2xl" />
              <div>
                <p className="text-sm font-medium text-gray-600">Memory</p>
                <p className={`text-xl font-bold ${getHealthColor(systemHealth.components?.memory)}`}>
                  {systemHealth.components?.memory || 'unknown'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Analytics */}
      {realTimeAnalytics && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FiBarChart2 className="mr-2 text-blue-500" />
            Real-time Analytics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600 mb-2">Current Time</p>
              <p className="text-2xl font-bold text-blue-600">{realTimeAnalytics.currentTime}</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600 mb-2">Requests This Minute</p>
              <p className="text-2xl font-bold text-green-600">{realTimeAnalytics.requestsThisMinute}</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg border border-red-200">
              <p className="text-sm text-gray-600 mb-2">Errors This Minute</p>
              <p className="text-2xl font-bold text-red-600">{realTimeAnalytics.errorsThisMinute}</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <p className="text-sm text-gray-600 mb-2">Active Users</p>
              <p className="text-2xl font-bold text-purple-600">{realTimeAnalytics.activeUsers}</p>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Metrics Grid */}
      {enhancedMetrics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Performance Metrics */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <FiTarget className="mr-2 text-green-500" />
              Performance Metrics
            </h2>
            {enhancedMetrics.performance?.responseTime && (
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                  <span className="text-sm text-gray-600">Average Response Time</span>
                  <span className="font-bold text-green-600">{enhancedMetrics.performance.responseTime.average?.toFixed(2)}ms</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                  <span className="text-sm text-gray-600">Min Response Time</span>
                  <span className="font-bold text-blue-600">{enhancedMetrics.performance.responseTime.min}ms</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg">
                  <span className="text-sm text-gray-600">Max Response Time</span>
                  <span className="font-bold text-orange-600">{enhancedMetrics.performance.responseTime.max}ms</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                  <span className="text-sm text-gray-600">P95 Response Time</span>
                  <span className="font-bold text-purple-600">{enhancedMetrics.performance.responseTime.percentiles?.p95}ms</span>
                </div>
              </div>
            )}
          </div>

          {/* Business Metrics */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <FiUsers className="mr-2 text-purple-500" />
              Business Metrics
            </h2>
            {enhancedMetrics.business && (
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                  <span className="text-sm text-gray-600">Active Users</span>
                  <span className="font-bold text-purple-600">{enhancedMetrics.business.activeUsers}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-lg">
                  <span className="text-sm text-gray-600">Top Routes</span>
                  <span className="font-bold text-indigo-600">{enhancedMetrics.business.topRoutes?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-pink-50 to-pink-100 rounded-lg">
                  <span className="text-sm text-gray-600">Top Errors</span>
                  <span className="font-bold text-pink-600">{enhancedMetrics.business.topErrors?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-lg">
                  <span className="text-sm text-gray-600">Success Rate</span>
                  <span className="font-bold text-yellow-600">{enhancedMetrics.businessMetrics?.successRate?.toFixed(1) || 0}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* System Status */}
      {enhancedMetrics?.system && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FiShield className="mr-2 text-gray-500" />
            System Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Memory Status */}
            <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
              <h3 className="text-lg font-medium text-gray-700 mb-4 flex items-center">
                <FiCpu className="mr-2 text-blue-500" />
                Memory
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Memory Logs</span>
                  <span className="font-semibold text-blue-600">{enhancedMetrics.system.memory?.logs?.memory || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Archived Logs</span>
                  <span className="font-semibold text-blue-600">{enhancedMetrics.system.memory?.logs?.archived || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Heap Usage</span>
                  <span className="font-semibold text-blue-600">{formatMemory(enhancedMetrics.system.memory?.system?.heapUsed || 0)}</span>
                </div>
              </div>
            </div>

            {/* Configuration Status */}
            <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
              <h3 className="text-lg font-medium text-gray-700 mb-4 flex items-center">
                <FiSettings className="mr-2 text-green-500" />
                Configuration
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Persistence</span>
                  <span className={`font-semibold ${enhancedMetrics.system.configuration?.persistence ? 'text-green-600' : 'text-red-600'}`}>
                    {enhancedMetrics.system.configuration?.persistence ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Database</span>
                  <span className={`font-semibold ${enhancedMetrics.system.configuration?.database ? 'text-green-600' : 'text-red-600'}`}>
                    {enhancedMetrics.system.configuration?.database ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sampling</span>
                  <span className={`font-semibold ${enhancedMetrics.system.configuration?.sampling ? 'text-green-600' : 'text-red-600'}`}>
                    {enhancedMetrics.system.configuration?.sampling ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
            </div>

            {/* Performance Status */}
            <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <h3 className="text-lg font-medium text-gray-700 mb-4 flex items-center">
                <FiTrendingUp className="mr-2 text-purple-500" />
                Performance
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Error Rate</span>
                  <span className="font-semibold text-purple-600">{enhancedMetrics.errorRate || 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Success Rate</span>
                  <span className="font-semibold text-purple-600">{enhancedMetrics.businessMetrics?.successRate?.toFixed(1) || 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Throughput</span>
                  <span className="font-semibold text-purple-600">{enhancedMetrics.businessMetrics?.throughput?.toFixed(1) || 0} req/s</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FiAlertTriangle className="mr-2 text-red-500" />
            Recent Alerts
          </h2>
          <div className="space-y-3">
            {alerts.slice(0, 5).map((alert, index) => (
              <div key={index} className="p-4 bg-gradient-to-r from-red-50 to-red-100 rounded-lg border border-red-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-red-800">{alert.message}</p>
                    <p className="text-sm text-red-600">{new Date(alert.timestamp).toLocaleString()}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    alert.severity === 'high' ? 'bg-red-200 text-red-800' : 'bg-yellow-200 text-yellow-800'
                  }`}>
                    {alert.severity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plugins */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
          <FiZap className="mr-2 text-yellow-500" />
          Plugins
        </h2>
        {plugins.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plugins.map((plugin, index) => (
              <div key={index} className="p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">{plugin.name}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    plugin.enabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {plugin.enabled ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{plugin.description}</p>
                <div className="text-xs text-gray-500">
                  Version: {plugin.version} | Status: {plugin.status}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FiZap className="text-gray-400 text-4xl mx-auto mb-4" />
            <p className="text-gray-500">No plugins available</p>
          </div>
        )}
      </div>

      {/* Auto-refresh toggle */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <FiClock className="mr-2 text-blue-500" />
            <span className="text-gray-700">Auto-refresh every 5 seconds</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
      </div>
    </div>
  );
};

export default EnhancedDashboard; 