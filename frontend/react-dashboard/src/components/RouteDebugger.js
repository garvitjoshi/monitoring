import React, { useState, useEffect, useRef } from 'react';
import { 
  FiTerminal, 
  FiSearch, 
  FiTrendingUp, 
  FiAlertTriangle, 
  FiClock,
  FiCode,
  FiRefreshCw,
  FiMaximize2,
  FiMinimize2,
  FiActivity
} from 'react-icons/fi';
import { format } from 'date-fns';
import { monitoringApi } from '../utils/api';

// Reuse the RouteTerminal component from LogDetailModal
const RouteTerminal = ({ route, requestId = null, logs = [], consoleLogs = [] }) => {
  const [isExpanded, setIsExpanded] = useState(true); // Default expanded for RouteDebugger
  const [autoScroll, setAutoScroll] = useState(true);
  const [realTimeLogs, setRealTimeLogs] = useState([]);
  const [realTimeConsoleLogs, setRealTimeConsoleLogs] = useState([]);
  const [isStreaming, setIsStreaming] = useState(true);
  const logStreamRef = useRef(null);
  const consoleStreamRef = useRef(null);

  const getLogTypeColor = (log) => {
    if (log.statusCode >= 500) return '#ef4444'; // red
    if (log.statusCode >= 400) return '#f59e0b'; // yellow
    if (log.statusCode >= 300) return '#3b82f6'; // blue
    return '#10b981'; // green
  };

  const formatLogEntry = (log) => {
    const timestamp = format(new Date(log.timestamp), 'HH:mm:ss.SSS');
    const method = log.method?.padEnd(6) || 'APP   ';
    const status = log.statusCode || '---';
    const duration = log.responseTime || log.duration || 0;
    const path = log.path || log.url || '';
    
    return `[${timestamp}] ${method} ${status} ${path} (${duration}ms)`;
  };

  const formatConsoleLogEntry = (log) => {
    const timestamp = format(new Date(log.timestamp), 'HH:mm:ss.SSS');
    const level = log.level?.toUpperCase().padEnd(5) || 'INFO ';
    const message = log.message || '';
    
    return `[${timestamp}] [${level}] ${message}`;
  };

  const getLogLevel = (log) => {
    if (log.statusCode >= 500) return 'ERROR';
    if (log.statusCode >= 400) return 'WARN ';
    if (log.statusCode >= 300) return 'INFO ';
    return 'DEBUG';
  };

  // Setup real-time streaming
  useEffect(() => {
    if (!isStreaming) {
      if (logStreamRef.current) {
        logStreamRef.current.close();
        logStreamRef.current = null;
      }
      if (consoleStreamRef.current) {
        consoleStreamRef.current.close();
        consoleStreamRef.current = null;
      }
      return;
    }

    // Check if API is initialized
    if (!monitoringApi.routes || !monitoringApi.routes.stream || !monitoringApi.routes.consoleStream) {
      console.log('⏳ Waiting for API initialization in RouteDebugger...');
      return;
    }

    // Setup HTTP log stream
    const logStream = monitoringApi.createLogStream();
    logStreamRef.current = logStream;

    logStream.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'log') {
        const log = data.data;
        // Only add logs for the current route
        if (log.path === route || log.url === route || log.route === route) {
          setRealTimeLogs(prev => [log, ...prev.slice(0, 99)]); // Keep last 100 logs
        }
      } else if (data.type === 'cleared') {
        setRealTimeLogs([]);
      }
    };

    logStream.onerror = () => {
      console.error('❌ Log stream connection error');
      setIsStreaming(false);
    };

    // Setup console log stream
    const consoleStream = monitoringApi.createConsoleStream();
    consoleStreamRef.current = consoleStream;

    consoleStream.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'console-log') {
        setRealTimeConsoleLogs(prev => [data.data, ...prev.slice(0, 99)]); // Keep last 100 logs
      } else if (data.type === 'console-cleared') {
        setRealTimeConsoleLogs([]);
      }
    };

    consoleStream.onerror = () => {
      console.error('❌ Console stream connection error');
    };

    return () => {
      if (logStreamRef.current) {
        logStreamRef.current.close();
      }
      if (consoleStreamRef.current) {
        consoleStreamRef.current.close();
      }
    };
  }, [isStreaming, route]);

  return (
    <div style={{
      backgroundColor: '#1a1a1a',
      border: '1px solid #333',
      borderRadius: '8px',
      fontFamily: 'Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      fontSize: '12px',
      color: '#e5e7eb',
      overflow: 'hidden'
    }}>
      {/* Terminal Header */}
      <div style={{
        backgroundColor: '#2d2d2d',
        padding: '8px 12px',
        borderBottom: '1px solid #333',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FiTerminal size={14} color="#10b981" />
          <span style={{ color: '#10b981', fontWeight: '600' }}>Route Terminal</span>
          <span style={{ color: '#6b7280' }}>
            {route} {requestId && `(Request: ${requestId.substring(0, 8)}...)`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
            <input
              type="checkbox"
              checked={isStreaming}
              onChange={(e) => setIsStreaming(e.target.checked)}
              style={{ margin: 0 }}
            />
            Live
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              style={{ margin: 0 }}
            />
            Auto-scroll
          </label>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              background: 'none',
              border: 'none',
              color: '#6b7280',
              cursor: 'pointer',
              fontSize: '11px'
            }}
          >
            {isExpanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>

      {/* Terminal Content */}
      <div style={{
        height: isExpanded ? '300px' : '150px',
        overflow: 'auto',
        padding: '8px',
        backgroundColor: '#0f0f0f'
      }}>
        {logs.length === 0 && consoleLogs.length === 0 ? (
          <div style={{ 
            color: '#6b7280', 
            fontStyle: 'italic',
            textAlign: 'center',
            padding: '20px'
          }}>
            No route-specific logs found
          </div>
        ) : (
          <div>
            {/* Terminal Header Info */}
            <div style={{ color: '#10b981', marginBottom: '8px' }}>
              ┌─ Route Logs: {route}
            </div>
            <div style={{ color: '#6b7280', marginBottom: '12px' }}>
              │ Found {logs.length + realTimeLogs.length} HTTP logs, {consoleLogs.length + realTimeConsoleLogs.length} console logs (most recent first)
              {isStreaming && <span style={{ color: '#10b981', marginLeft: '8px' }}>⚡ Live streaming enabled</span>}
            </div>
            
            {/* HTTP Log Entries */}
            {(logs.length > 0 || realTimeLogs.length > 0) && (
              <>
                <div style={{ color: '#3b82f6', marginBottom: '8px', fontSize: '11px' }}>
                  │ 📡 HTTP Requests:
                </div>
                {/* Real-time logs first (newest) */}
                {realTimeLogs.map((log, index) => (
                  <div key={`realtime-http-${index}`} style={{
                    marginBottom: '4px',
                    color: getLogTypeColor(log),
                    wordBreak: 'break-all',
                    fontWeight: 'bold' // Highlight real-time logs
                  }}>
                    <span style={{ color: '#6b7280' }}>│ </span>
                    <span style={{ color: '#f59e0b' }}>[{getLogLevel(log)}]</span>
                    <span style={{ marginLeft: '8px' }}>{formatLogEntry(log)}</span>
                    <span style={{ color: '#10b981', marginLeft: '8px', fontSize: '10px' }}>⚡ LIVE</span>
                    
                    {/* Additional context for errors */}
                    {log.statusCode >= 400 && log.error && (
                      <div style={{
                        marginLeft: '16px',
                        color: '#ef4444',
                        fontSize: '11px',
                        marginTop: '2px'
                      }}>
                        │   └─ Error: {log.error.message || 'Unknown error'}
                      </div>
                    )}
                  </div>
                ))}
                {/* Static logs */}
                {logs.map((log, index) => (
                  <div key={`static-http-${index}`} style={{
                    marginBottom: '4px',
                    color: getLogTypeColor(log),
                    wordBreak: 'break-all'
                  }}>
                    <span style={{ color: '#6b7280' }}>│ </span>
                    <span style={{ color: '#f59e0b' }}>[{getLogLevel(log)}]</span>
                    <span style={{ marginLeft: '8px' }}>{formatLogEntry(log)}</span>
                    
                    {/* Additional context for errors */}
                    {log.statusCode >= 400 && log.error && (
                      <div style={{
                        marginLeft: '16px',
                        color: '#ef4444',
                        fontSize: '11px',
                        marginTop: '2px'
                      }}>
                        │   └─ Error: {log.error.message || 'Unknown error'}
                      </div>
                    )}
                    
                    {/* Show request/response details for current request */}
                    {log.requestId === requestId && (
                      <div style={{
                        marginLeft: '16px',
                        color: '#3b82f6',
                        fontSize: '11px',
                        marginTop: '2px'
                      }}>
                        │   └─ Current Request {log.query ? `(Query: ${JSON.stringify(log.query)})` : ''}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
            
            {/* Console Log Entries */}
            {(consoleLogs.length > 0 || realTimeConsoleLogs.length > 0) && (
              <>
                <div style={{ color: '#8b5cf6', marginBottom: '8px', marginTop: '12px', fontSize: '11px' }}>
                  │ 🖥️ Console Output:
                </div>
                {/* Real-time console logs first */}
                {realTimeConsoleLogs.map((log, index) => (
                  <div key={`realtime-console-${index}`} style={{
                    marginBottom: '2px',
                    color: log.level === 'error' ? '#ef4444' : 
                           log.level === 'warn' ? '#f59e0b' : 
                           log.level === 'info' ? '#10b981' : '#6b7280',
                    wordBreak: 'break-all',
                    fontSize: '11px',
                    fontWeight: 'bold' // Highlight real-time logs
                  }}>
                    <span style={{ color: '#6b7280' }}>│ </span>
                    {formatConsoleLogEntry(log)}
                    <span style={{ color: '#10b981', marginLeft: '8px', fontSize: '10px' }}>⚡ LIVE</span>
                  </div>
                ))}
                {/* Static console logs */}
                {consoleLogs.map((log, index) => (
                  <div key={`static-console-${index}`} style={{
                    marginBottom: '2px',
                    color: log.level === 'error' ? '#ef4444' : 
                           log.level === 'warn' ? '#f59e0b' : 
                           log.level === 'info' ? '#10b981' : '#6b7280',
                    wordBreak: 'break-all',
                    fontSize: '11px'
                  }}>
                    <span style={{ color: '#6b7280' }}>│ </span>
                    {formatConsoleLogEntry(log)}
                  </div>
                ))}
              </>
            )}
            
            <div style={{ color: '#6b7280', marginTop: '8px' }}>
              └─ End of logs
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const RouteDebugger = ({ onClose }) => {
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [debugData, setDebugData] = useState(null);
  const [routeLogs, setRouteLogs] = useState([]);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('overview'); // overview, logs, performance, debug
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const terminalRef = useRef(null);

  // Load routes on component mount
  useEffect(() => {
    loadRoutes();
  }, []);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [routeLogs, debugData]);

  const loadRoutes = async () => {
    try {
      console.log('🔍 Loading route analytics...');
      const data = await monitoringApi.getRouteAnalytics();
      console.log('📥 Route analytics response:', data);
      setRoutes(data.routeBreakdown || []);
    } catch (error) {
      console.error('❌ Failed to load routes:', error);
      setRoutes([]);
    }
  };

  const selectRoute = async (route) => {
    setSelectedRoute(route);
    setLoading(true);
    
    try {
      console.log('🔍 Loading data for route:', route);
      // Load all data for the route
      const [debugResponse, logsResponse, perfResponse] = await Promise.all([
        monitoringApi.getRouteDebugInfo(route),
        monitoringApi.getRouteLogs(route, { limit: 50 }),
        monitoringApi.getRoutePerformance(route)
      ]);
      
      console.log('📥 Route debug response:', debugResponse);
      console.log('📥 Route logs response:', logsResponse);
      console.log('📥 Route performance response:', perfResponse);
      
      setDebugData(debugResponse);
      setRouteLogs(logsResponse.logs || []);
      setPerformance(perfResponse);
      
      // Extract console logs from the response
      const consoleLogs = logsResponse.consoleLogs || [];
      setConsoleLogs(consoleLogs);
    } catch (error) {
      console.error('❌ Failed to load route data:', error);
      setDebugData(null);
      setRouteLogs([]);
      setPerformance(null);
    } finally {
      setLoading(false);
    }
  };

  const filteredRoutes = routes.filter(route =>
    route.route.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status) => {
    if (status >= 500) return '#ef4444';
    if (status >= 400) return '#f59e0b';
    if (status >= 300) return '#3b82f6';
    return '#10b981';
  };

  const getPerformanceColor = (time) => {
    if (time > 1000) return '#ef4444';
    if (time > 500) return '#f59e0b';
    if (time > 200) return '#3b82f6';
    return '#10b981';
  };

  const renderTerminalOutput = () => {
    if (!selectedRoute) {
      return (
        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
          <FiTerminal size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p>Select a route to start debugging</p>
        </div>
      );
    }

    if (loading) {
      return (
        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
          <FiRefreshCw size={24} className="spin" style={{ marginBottom: '16px' }} />
          <p>Loading route data...</p>
        </div>
      );
    }

    switch (view) {
      case 'overview':
        return renderOverview();
      case 'logs':
        return renderLogs();
      case 'performance':
        return renderPerformance();
      case 'debug':
        return renderDebugAnalysis();
      default:
        return renderOverview();
    }
  };

  const renderOverview = () => {
    if (!debugData) {
      return (
        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
          <FiActivity size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p>No debug data available for this route</p>
        </div>
      );
    }

    return (
      <div style={{ padding: '16px', color: '#e2e8f0', fontFamily: 'monospace' }}>
        <div style={{ marginBottom: '20px' }}>
          <span style={{ color: '#22d3ee' }}>╭─</span>
          <span style={{ color: '#f1f5f9', fontWeight: 'bold' }}> Route Analysis: {selectedRoute}</span>
        </div>
        
        {/* Summary */}
        <div style={{ marginBottom: '16px', paddingLeft: '20px' }}>
          <div style={{ color: '#10b981', marginBottom: '8px' }}>📊 Summary</div>
          <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
            <div>• Total Requests: <span style={{ color: '#fbbf24' }}>{debugData.summary?.totalRequests || 0}</span></div>
            <div>• Success Rate: <span style={{ color: (debugData.summary?.successRate || 0) > 95 ? '#10b981' : '#ef4444' }}>{debugData.summary?.successRate || 0}%</span></div>
            <div>• Avg Response: <span style={{ color: getPerformanceColor(debugData.summary?.averageResponseTime || 0) }}>{debugData.summary?.averageResponseTime || 0}ms</span></div>
            <div>• Timespan: {debugData.summary?.timespan?.first ? format(new Date(debugData.summary.timespan.first), 'MMM dd HH:mm') : 'N/A'} → {debugData.summary?.timespan?.last ? format(new Date(debugData.summary.timespan.last), 'MMM dd HH:mm') : 'N/A'}</div>
          </div>
        </div>

        {/* Error Summary */}
        {debugData.errorAnalysis?.totalErrors > 0 && (
          <div style={{ marginBottom: '16px', paddingLeft: '20px' }}>
            <div style={{ color: '#ef4444', marginBottom: '8px' }}>🚨 Errors ({debugData.errorAnalysis.totalErrors})</div>
            <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
              {Object.entries(debugData.errorAnalysis.errorTypes || {}).map(([status, count]) => (
                <div key={status}>• Status {status}: <span style={{ color: getStatusColor(parseInt(status)) }}>{count} errors</span></div>
              ))}
            </div>
          </div>
        )}

        {/* Performance Summary */}
        {debugData.performance && (
          <div style={{ marginBottom: '16px', paddingLeft: '20px' }}>
            <div style={{ color: '#3b82f6', marginBottom: '8px' }}>⚡ Performance</div>
            <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
              <div>• Response Time Distribution:</div>
              {Object.entries(debugData.performance.responseTimeDistribution || {}).map(([range, count]) => (
                <div key={range} style={{ paddingLeft: '16px' }}>• {range}: <span style={{ color: '#fbbf24' }}>{count} requests</span></div>
              ))}
            </div>
          </div>
        )}

        <div style={{ color: '#64748b', fontSize: '12px', paddingLeft: '20px', marginTop: '20px' }}>
          Use the tabs above to explore logs, performance metrics, and detailed analysis.
        </div>
      </div>
    );
  };

  const renderLogs = () => {
    return (
      <div style={{ padding: '16px', height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginBottom: '16px', color: '#e2e8f0' }}>
          <span style={{ color: '#22d3ee' }}>╭─</span>
          <span style={{ color: '#f1f5f9', fontWeight: 'bold' }}> Route Terminal: {selectedRoute}</span>
        </div>
        
        <div style={{ flex: 1 }}>
          <RouteTerminal 
            route={selectedRoute}
            logs={routeLogs}
            consoleLogs={consoleLogs}
          />
        </div>

        {/* Quick Actions */}
        <div style={{ 
          marginTop: '12px', 
          display: 'flex', 
          gap: '8px',
          paddingTop: '12px',
          borderTop: '1px solid #334155'
        }}>
                     <button
             onClick={() => selectRoute(selectedRoute)}
             style={{
              padding: '8px 12px',
              backgroundColor: '#0f172a',
              color: '#22d3ee',
              border: '1px solid #334155',
              borderRadius: '4px',
              fontSize: '0.75rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <FiRefreshCw size={12} />
            Refresh Logs
          </button>
          <button
            onClick={() => {
              const terminalData = `Route: ${selectedRoute}\nLogs: ${routeLogs.length}\n\n${routeLogs.map(l => 
                `[${format(new Date(l.timestamp), 'HH:mm:ss')}] ${l.method} ${l.statusCode} ${l.path} (${l.responseTime}ms)`
              ).join('\n')}`;
              navigator.clipboard.writeText(terminalData);
            }}
            style={{
              padding: '8px 12px',
              backgroundColor: '#0f172a',
              color: '#22d3ee',
              border: '1px solid #334155',
              borderRadius: '4px',
              fontSize: '0.75rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            📋 Copy All
          </button>
        </div>
      </div>
    );
  };

  const renderPerformance = () => {
    if (!performance) return null;

    return (
      <div style={{ padding: '16px', color: '#e2e8f0', fontFamily: 'monospace' }}>
        <div style={{ marginBottom: '20px' }}>
          <span style={{ color: '#22d3ee' }}>╭─</span>
          <span style={{ color: '#f1f5f9', fontWeight: 'bold' }}> Performance Metrics: {selectedRoute}</span>
        </div>
        
        <div style={{ paddingLeft: '20px' }}>
          {/* Response Time Stats */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ color: '#10b981', marginBottom: '8px' }}>⚡ Response Times</div>
            <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
              <div>• Average: <span style={{ color: getPerformanceColor(performance.averageResponseTime) }}>{performance.averageResponseTime}ms</span></div>
              <div>• Min: <span style={{ color: '#10b981' }}>{performance.minResponseTime}ms</span></div>
              <div>• Max: <span style={{ color: '#ef4444' }}>{performance.maxResponseTime}ms</span></div>
              <div>• P50: <span style={{ color: getPerformanceColor(performance.p50) }}>{performance.p50}ms</span></div>
              <div>• P90: <span style={{ color: getPerformanceColor(performance.p90) }}>{performance.p90}ms</span></div>
              <div>• P95: <span style={{ color: getPerformanceColor(performance.p95) }}>{performance.p95}ms</span></div>
              <div>• P99: <span style={{ color: getPerformanceColor(performance.p99) }}>{performance.p99}ms</span></div>
            </div>
          </div>

          {/* Time Distribution */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ color: '#3b82f6', marginBottom: '8px' }}>📊 Time Distribution</div>
            <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
              <div>• Under 100ms: <span style={{ color: '#10b981' }}>{performance.timeDistribution['under-100ms']} requests</span></div>
              <div>• 100-500ms: <span style={{ color: '#3b82f6' }}>{performance.timeDistribution['100-500ms']} requests</span></div>
              <div>• 500ms-1s: <span style={{ color: '#f59e0b' }}>{performance.timeDistribution['500ms-1s']} requests</span></div>
              <div>• Over 1s: <span style={{ color: '#ef4444' }}>{performance.timeDistribution['over-1s']} requests</span></div>
            </div>
          </div>

          {/* Issues */}
          {(performance.slowRequests > 0 || performance.errorRate > 0) && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ color: '#ef4444', marginBottom: '8px' }}>⚠️ Issues</div>
              <div style={{ paddingLeft: '16px', fontSize: '14px' }}>
                {performance.slowRequests > 0 && (
                  <div>• Slow requests (&gt;1s): <span style={{ color: '#ef4444' }}>{performance.slowRequests}</span></div>
                )}
                {performance.errorRate > 0 && (
                  <div>• Error rate: <span style={{ color: '#ef4444' }}>{performance.errorRate}%</span></div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDebugAnalysis = () => {
    if (!debugData) return null;

    return (
      <div style={{ padding: '16px', color: '#e2e8f0', fontFamily: 'monospace', fontSize: '13px' }}>
        <div style={{ marginBottom: '20px' }}>
          <span style={{ color: '#22d3ee' }}>╭─</span>
          <span style={{ color: '#f1f5f9', fontWeight: 'bold' }}> Debug Analysis: {selectedRoute}</span>
        </div>
        
        <div style={{ paddingLeft: '20px' }}>
          {/* Common Errors */}
          {Object.keys(debugData.errorAnalysis.commonErrorMessages).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ color: '#ef4444', marginBottom: '8px' }}>🔍 Common Errors</div>
              <div style={{ paddingLeft: '16px' }}>
                {Object.entries(debugData.errorAnalysis.commonErrorMessages).map(([message, count]) => (
                  <div key={message} style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#fbbf24' }}>{count}x</span> {message}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Request Patterns */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ color: '#a78bfa', marginBottom: '8px' }}>🕒 Hourly Distribution</div>
            <div style={{ paddingLeft: '16px', display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '8px' }}>
              {Object.entries(debugData.patterns.hourlyDistribution).map(([hour, count]) => (
                <div key={hour} style={{ fontSize: '11px' }}>
                  {hour}h: <span style={{ color: '#fbbf24' }}>{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* User Agents */}
          {Object.keys(debugData.patterns.userAgents).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ color: '#06b6d4', marginBottom: '8px' }}>🌐 User Agents</div>
              <div style={{ paddingLeft: '16px' }}>
                {Object.entries(debugData.patterns.userAgents).slice(0, 5).map(([ua, count]) => (
                  <div key={ua} style={{ marginBottom: '2px', fontSize: '12px' }}>
                    <span style={{ color: '#fbbf24' }}>{count}x</span> {ua}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Error Timeline */}
          {debugData.errorAnalysis.errorTimeline.length > 0 && (
            <div>
              <div style={{ color: '#ef4444', marginBottom: '8px' }}>📅 Recent Errors</div>
              <div style={{ paddingLeft: '16px' }}>
                {debugData.errorAnalysis.errorTimeline.slice(-5).map((error, index) => (
                  <div key={index} style={{ marginBottom: '4px', fontSize: '12px' }}>
                    <span style={{ color: '#64748b' }}>
                      {format(new Date(error.timestamp), 'MM-dd HH:mm')}
                    </span>
                    {' '}
                    <span style={{ color: getStatusColor(error.status) }}>
                      {error.status}
                    </span>
                    {' '}
                    <span style={{ color: '#e2e8f0' }}>
                      {error.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{
      position: 'fixed',
      top: isExpanded ? '0' : '50px',
      left: isExpanded ? '0' : '50px',
      right: isExpanded ? '0' : '50px',
      bottom: isExpanded ? '0' : '50px',
      background: '#0f172a',
      border: isExpanded ? 'none' : '1px solid #334155',
      borderRadius: isExpanded ? '0' : '12px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Consolas, Monaco, "Courier New", monospace',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      transition: 'all 0.3s ease'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
        padding: '12px 16px',
        borderBottom: '1px solid #475569',
        borderRadius: isExpanded ? '0' : '12px 12px 0 0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FiCode size={18} style={{ color: '#22d3ee' }} />
          <span style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: '600' }}>
            Route Debugger
          </span>
          {selectedRoute && (
            <span style={{ 
              color: '#fbbf24', 
              fontSize: '0.875rem',
              background: 'rgba(251, 191, 36, 0.1)',
              padding: '4px 8px',
              borderRadius: '4px'
            }}>
              {selectedRoute}
            </span>
          )}
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px'
            }}
          >
            {isExpanded ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
          </button>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#ef4444',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px'
            }}
          >
            ✕
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <div style={{
          width: '300px',
          borderRight: '1px solid #334155',
          background: '#1e293b',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Search */}
          <div style={{ padding: '12px' }}>
            <div style={{ position: 'relative' }}>
              <FiSearch size={16} style={{ 
                position: 'absolute', 
                left: '8px', 
                top: '8px', 
                color: '#64748b' 
              }} />
              <input
                type="text"
                placeholder="Search routes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 8px 8px 32px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Routes List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px' }}>
            {filteredRoutes.length === 0 ? (
              <div style={{ 
                padding: '20px', 
                textAlign: 'center', 
                color: '#64748b',
                fontSize: '14px'
              }}>
                {routes.length === 0 ? (
                  <div>
                    <div style={{ marginBottom: '8px' }}>📊 No routes found</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                      Routes will appear here as your application receives requests
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ marginBottom: '8px' }}>🔍 No routes match your search</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                      Try adjusting your search term
                    </div>
                  </div>
                )}
              </div>
            ) : (
              filteredRoutes.map((route) => (
                <div
                  key={route.route}
                  onClick={() => selectRoute(route.route)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    marginBottom: '4px',
                    background: selectedRoute === route.route ? '#334155' : 'transparent',
                    border: selectedRoute === route.route ? '1px solid #64748b' : '1px solid transparent',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ 
                    color: '#e2e8f0', 
                    fontSize: '13px', 
                    fontWeight: '500',
                    marginBottom: '2px'
                  }}>
                    {route.route}
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    fontSize: '11px', 
                    color: '#94a3b8' 
                  }}>
                    <span>{route.requests} req</span>
                    <span style={{ color: route.errorRate > 0 ? '#ef4444' : '#10b981' }}>
                      {route.errorRate}% err
                    </span>
                    <span style={{ color: getPerformanceColor(route.averageResponseTime) }}>
                      {route.averageResponseTime}ms
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Tabs */}
          {selectedRoute && (
            <div style={{
              display: 'flex',
              borderBottom: '1px solid #334155',
              background: '#1e293b'
            }}>
              {[
                { id: 'overview', label: 'Overview', icon: FiActivity },
                { id: 'logs', label: 'Logs', icon: FiTerminal },
                { id: 'performance', label: 'Performance', icon: FiTrendingUp },
                { id: 'debug', label: 'Debug', icon: FiAlertTriangle }
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  style={{
                    padding: '12px 16px',
                    background: view === id ? '#0f172a' : 'transparent',
                    border: 'none',
                    color: view === id ? '#22d3ee' : '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Terminal Output */}
          <div
            ref={terminalRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              background: '#0f172a'
            }}
          >
            {renderTerminalOutput()}
          </div>
        </div>
      </div>

      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default RouteDebugger; 