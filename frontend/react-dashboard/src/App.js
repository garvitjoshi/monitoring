import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FiRefreshCw, FiActivity, FiWifi, FiWifiOff, FiClock } from 'react-icons/fi';
import MetricsGrid from './components/MetricsGrid';
import LogViewer from './components/LogViewer';
import PrometheusMetrics from './components/PrometheusMetrics';
import SystemStatus from './components/SystemStatus';
import LogDetailModal from './components/LogDetailModal';
import TerminalLogs from './components/TerminalLogs';
import EnhancedDashboard from './components/EnhancedDashboard';
import InstanceFilter from './components/InstanceFilter';
import { monitoringApi } from './utils/api';
import { PerformanceMonitor, optimizeMemoryUsage, debounce } from './utils/performance';

function App() {
  const [metrics, setMetrics] = useState(null);
  const [logs, setLogs] = useState({ logs: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [connected, setConnected] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [gradientIndex, setGradientIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [showEnhancedDashboard, setShowEnhancedDashboard] = useState(false);
  
  // Instance filtering for Level 3 monitoring
  const [availableInstances, setAvailableInstances] = useState([]);
  const [selectedInstance, setSelectedInstance] = useState('all');
  const [isLevel3Monitoring, setIsLevel3Monitoring] = useState(false);
  const [currentInstance, setCurrentInstance] = useState(null);

  // Initialize performance monitor
  const performanceMonitor = useMemo(() => new PerformanceMonitor(), []);

  // Beautiful gradient backgrounds that change every 10 minutes
  const gradients = useMemo(() => [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  ], []);

  // Update current time every second
  useEffect(() => {
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timeInterval);
  }, []);

  // Initialize performance optimizations
  useEffect(() => {
    optimizeMemoryUsage();
    performanceMonitor.start();

    return () => {
      performanceMonitor.stop();
    };
  }, [performanceMonitor]);

  // Update performance metrics
  useEffect(() => {
    const interval = setInterval(() => {
      const metrics = performanceMonitor.getMetrics();
      setPerformanceMetrics(metrics);
    }, 5000);

    return () => clearInterval(interval);
  }, [performanceMonitor]);

  // Initialize API configuration
  useEffect(() => {
    const initializeAPI = async () => {
      try {
        console.log('🔄 Initializing API configuration...');
        await monitoringApi.initialize();
        console.log('✅ API configuration initialized');
      } catch (error) {
        console.error('❌ Failed to initialize API configuration:', error);
      }
    };
    
    initializeAPI();
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      
      // Wait for API to be ready
      if (!monitoringApi.isReady()) {
        console.log('⏳ Waiting for API to be ready...');
        return;
      }
      
      // Check if this is Level 3 monitoring (shared database)
      const config = monitoringApi.getConfig();
      const isLevel3 = config.config?.level === 'level3' && !config.config?.instanceIsolation;
      setIsLevel3Monitoring(isLevel3);
      
      // Get available instances for Level 3 monitoring
      if (isLevel3) {
        try {
          const instancesResponse = await monitoringApi.getInstances();
          const instances = instancesResponse.instances || [];
          setAvailableInstances(instances);
          
          // Set current instance (first one is considered the latest/current)
          if (instances.length > 0) {
            setCurrentInstance(instances[0]);
          }
        } catch (error) {
          // Could not fetch instances, using default
          setAvailableInstances([]);
          setCurrentInstance(null);
        }
      }
      
      // Fetch data with instance filter
      const [metricsData, logsData] = await Promise.all([
        monitoringApi.getMetrics(selectedInstance !== 'all' ? { instanceId: selectedInstance } : {}),
        monitoringApi.getLogs({ 
          limit: 50,
          ...(selectedInstance !== 'all' ? { instanceId: selectedInstance } : {})
        })
      ]);
      
      setMetrics(metricsData);
      setLogs(logsData);
      setLastUpdated(new Date());
      setConnected(true);
    } catch (err) {
      setError(err.message);
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, [selectedInstance]);

  // Debounced refresh function for better performance
  const debouncedRefresh = useMemo(() => debounce(fetchData, 300), [fetchData]);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    debouncedRefresh();
  }, [debouncedRefresh]);

  const handleGradientChange = useCallback(() => {
    setGradientIndex(prev => (prev + 1) % gradients.length);
  }, [gradients.length]);

  useEffect(() => {
    const initialFetch = async () => {
      // Wait for API to be ready with retries
      let retries = 0;
      const maxRetries = 10;
      
      while (retries < maxRetries && !monitoringApi.isReady()) {
        // Waiting for API initialization...
        await new Promise(resolve => setTimeout(resolve, 1000));
        retries++;
      }
      
      if (monitoringApi.isReady()) {
        // API is ready, fetching data...
        fetchData();
      } else {
        // API failed to initialize after retries
        setError('Failed to initialize monitoring API');
      }
    };
    
    initialFetch();
  }, [fetchData]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchData();
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, fetchData]);

  // Change gradient background every 10 minutes (600,000 ms)
  useEffect(() => {
    const gradientInterval = setInterval(() => {
      setGradientIndex(prev => (prev + 1) % gradients.length);
    }, 600000); // 10 minutes

    return () => clearInterval(gradientInterval);
  }, [gradients.length]);

  // For testing: Change gradient every 30 seconds instead of 10 minutes
  // useEffect(() => {
  //   const gradientInterval = setInterval(() => {
  //     setGradientIndex(prev => (prev + 1) % gradients.length);
  //     setNextGradientChange(new Date(Date.now() + 30000)); // Set next change time
  //   }, 30000); // 30 seconds for testing

  //   return () => clearInterval(gradientInterval);
  // }, [gradients.length]);

  const formatUptime = (uptime) => {
    if (!uptime) return '0s';
    
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  if (loading && !metrics) {
    return (
      <div className="app">
        <div className="loading-message">
          <FiActivity size={24} />
          <p>Loading monitoring dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="app" 
      style={{
        background: gradients[gradientIndex],
        transition: 'background 30s ease-in-out',
        minHeight: '100vh',
        overflowX: 'hidden'
      }}
    >
      {/* Enhanced Header with Navigation */}
      <header className="enhanced-header">
        <div className="header-top">
          <div className="header-left">
            <h1 className="header-title">
              🔍 Sherlock API Monitoring Dashboard
            </h1>
            <p className="header-subtitle">Real-time monitoring and observability for your application</p>
          </div>
          
          <div className="header-right">
            <div className="time-display">
              <FiClock size={16} />
              <span className="current-time">{formatTime(currentTime)}</span>
            </div>
            
            <div className={`status-indicator ${connected ? 'status-connected' : 'status-disconnected'}`}>
              <div className="status-dot" />
              {connected ? (
                <>
                  <FiWifi size={14} />
                  Connected
                </>
              ) : (
                <>
                  <FiWifiOff size={14} />
                  Disconnected
                </>
              )}
            </div>

            {/* Instance Filter for Level 3 Monitoring - Compact Header Version */}
            <InstanceFilter
              availableInstances={availableInstances}
              selectedInstance={selectedInstance}
              onInstanceChange={setSelectedInstance}
              isLevel3Monitoring={isLevel3Monitoring}
              totalInstances={availableInstances.length}
              currentInstance={currentInstance}
              isCompact={true}
            />

            {/* Manual Gradient Change Button moved to top right */}
            <button 
              className="gradient-change-btn" 
              onClick={handleGradientChange}
            >
              <span>🌈</span>
            </button>
          </div>
        </div>
        
        <div className="header-controls">
          <button 
            className="enhanced-refresh-btn" 
            onClick={handleRefresh}
            disabled={loading}
          >
            <FiRefreshCw size={16} className={loading ? 'spinning' : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          
          {/* Manual Gradient Change Button for Testing */}
          {/* This button is now moved to the header-right */}
          
          <label className="enhanced-auto-refresh">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh: 5s
          </label>
          
          <button
            className="enhanced-toggle-btn"
            onClick={() => setShowEnhancedDashboard(!showEnhancedDashboard)}
          >
            {showEnhancedDashboard ? '📊 Classic View' : '🚀 Enhanced View'}
          </button>
          
          {lastUpdated && (
            <span className="last-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}

          {/* Performance Metrics Display */}
          {performanceMetrics && (
            <div className="performance-metrics">
              {performanceMetrics.memoryUsage && (
                <span className="memory-indicator">
                  {performanceMetrics.memoryUsage.percentage.toFixed(1)}% RAM
                </span>
              )}
            </div>
          )}
        </div>
        
        {error && (
          <div className="error-message enhanced-error">
            ⚠️ {error}
          </div>
        )}
      </header>

      {showEnhancedDashboard ? (
        <EnhancedDashboard 
          selectedInstance={selectedInstance}
          currentInstance={currentInstance}
          isLevel3Monitoring={isLevel3Monitoring}
        />
      ) : (
        <>
          {metrics && (
            <MetricsGrid 
              metrics={metrics}
              formatUptime={formatUptime}
              selectedInstance={selectedInstance}
              currentInstance={currentInstance}
              isLevel3Monitoring={isLevel3Monitoring}
            />
          )}

          <div className="dashboard-content">
            <div className="main-content">
              <LogViewer 
                initialLogs={logs}
                onRefresh={fetchData}
                onLogSelect={setSelectedLog}
                selectedInstance={selectedInstance}
                currentInstance={currentInstance}
                isLevel3Monitoring={isLevel3Monitoring}
              />
              
              <div style={{ marginTop: '20px' }}>
                <TerminalLogs 
                  selectedInstance={selectedInstance}
                  currentInstance={currentInstance}
                  isLevel3Monitoring={isLevel3Monitoring}
                />
              </div>
            </div>
            
            <div className="sidebar">
              <SystemStatus 
                metrics={metrics} 
                selectedInstance={selectedInstance}
                currentInstance={currentInstance}
                isLevel3Monitoring={isLevel3Monitoring}
              />
              <PrometheusMetrics 
                metrics={metrics} 
                selectedInstance={selectedInstance}
                currentInstance={currentInstance}
                isLevel3Monitoring={isLevel3Monitoring}
              />
            </div>
          </div>
        </>
      )}

      {/* Log Detail Modal - rendered at App level for proper positioning */}
      <LogDetailModal 
        log={selectedLog} 
        onClose={() => setSelectedLog(null)} 
      />
    </div>
  );
}

export default App; 