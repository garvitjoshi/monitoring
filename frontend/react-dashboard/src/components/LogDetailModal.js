import React, { useState, useEffect } from 'react';
import { FiX, FiCopy, FiActivity, FiAlertTriangle, FiClock, FiCode, FiTerminal } from 'react-icons/fi';
import { format } from 'date-fns';
import { monitoringApi } from '../utils/api';

// Terminal-like component for route-specific logs
const RouteTerminal = ({ route, requestId, logs = [] }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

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

  const getLogLevel = (log) => {
    if (log.statusCode >= 500) return 'ERROR';
    if (log.statusCode >= 400) return 'WARN ';
    if (log.statusCode >= 300) return 'INFO ';
    return 'DEBUG';
  };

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
        height: isExpanded ? '400px' : '200px',
        overflow: 'auto',
        padding: '8px',
        backgroundColor: '#0f0f0f'
      }}>
        {logs.length === 0 ? (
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
              │ Found {logs.length} log entries
            </div>
            
            {/* Log Entries */}
            {logs.map((log, index) => (
              <div key={index} style={{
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
            
            <div style={{ color: '#6b7280', marginTop: '8px' }}>
              └─ End of logs
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const LogDetailModal = ({ log, onClose }) => {
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [activeTab, setActiveTab] = useState('details');
  const [routeDebugInfo, setRouteDebugInfo] = useState(null);
  const [relatedLogs, setRelatedLogs] = useState([]);
  const [routeTerminalLogs, setRouteTerminalLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Extract route pattern from log URL
  const getRoutePattern = (url) => {
    if (!url) return url;
    return url
      .replace(/\/\d+/g, '/:id')
      .replace(/\/[a-f0-9]{24}/g, '/:objectId')
      .replace(/\/[a-f0-9-]{36}/g, '/:uuid')
      .replace(/\?.*$/, '');
  };

  // Load route-specific data when modal opens
  useEffect(() => {
    const loadRouteData = async () => {
      if (!log) return;
      
      setLoading(true);
      try {
        const requestId = log.id; // Use Request ID for precise matching
        const route = log.path || log.url;
        
        // Prioritize Request ID-based lookup for accurate data
        if (requestId) {
          try {
            // Try Request ID-based endpoints first (most accurate)
            const [debugInfo, requestLogs, terminalLogs] = await Promise.all([
              fetch(`/monitoring/api/request/${requestId}/debug`)
                .then(res => res.ok ? res.json() : null)
                .catch(() => null),
              fetch(`/monitoring/api/request/${requestId}/logs`)
                .then(res => res.ok ? res.json() : { logs: [] })
                .catch(() => ({ logs: [] })),
              // Get more logs for terminal view
              monitoringApi.getRouteLogs(route, { limit: 50 })
                .then(res => res.logs || [])
                .catch(() => [])
            ]);
            
            if (debugInfo || requestLogs.logs.length > 0) {
              setRouteDebugInfo(debugInfo);
              setRelatedLogs(requestLogs.logs || []);
              setRouteTerminalLogs(terminalLogs);
              return; // Success with Request ID lookup
            }
          } catch (error) {
            console.warn('Request ID lookup failed, falling back to route lookup:', error);
          }
        }
        
        // Fallback to route-based lookup if Request ID fails
        if (route) {
          const [debugInfo, routeLogs, terminalLogs] = await Promise.all([
            monitoringApi.getRouteDebugInfo(route).catch(() => null),
            monitoringApi.getRouteLogs(route, { limit: 10 }).catch(() => ({ logs: [] })),
            monitoringApi.getRouteLogs(route, { limit: 50 }).catch(() => ({ logs: [] }))
          ]);
          
          setRouteDebugInfo(debugInfo);
          setRelatedLogs(routeLogs.logs || []);
          setRouteTerminalLogs(terminalLogs.logs || []);
        }
      } catch (error) {
        console.error('Failed to load route data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRouteData();
  }, [log]);
  
  if (!log) return null;

  const getStatusColor = (statusCode) => {
    if (statusCode >= 500) return '#ef4444';
    if (statusCode >= 400) return '#f59e0b';
    if (statusCode >= 300) return '#3b82f6';
    return '#10b981';
  };

  // Generate curl command from log data
  const generateCurlCommand = () => {
    let curl = `curl -X ${log.method}`;
    
    // Add URL (use the host from headers or default to localhost)
    const host = log.headers?.host || 'localhost:3000';
    const protocol = log.headers?.['x-forwarded-proto'] || 'http';
    const fullUrl = `${protocol}://${host}${log.url}`;
    curl += ` "${fullUrl}"`;
    
    // Add headers (exclude some internal headers)
    const skipHeaders = ['host', 'connection', 'content-length', 'x-forwarded-for', 'x-forwarded-proto'];
    if (log.headers) {
      Object.entries(log.headers).forEach(([key, value]) => {
        if (!skipHeaders.includes(key.toLowerCase()) && !key.startsWith('x-')) {
          curl += ` \\\n  -H "${key}: ${value}"`;
        }
      });
    }
    
    // Add Content-Type if not already added and if there's a body
    if (log.requestBody && !log.headers?.['content-type']) {
      curl += ` \\\n  -H "Content-Type: application/json"`;
    }
    
    // Add request body
    if (log.requestBody) {
      const bodyStr = typeof log.requestBody === 'string' 
        ? log.requestBody 
        : JSON.stringify(log.requestBody);
      curl += ` \\\n  -d '${bodyStr}'`;
    }
    
    return curl;
  };

  const copyCurlToClipboard = () => {
    const curlCommand = generateCurlCommand();
    navigator.clipboard.writeText(curlCommand).then(() => {
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    });
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999, // Higher z-index to ensure it's always on top
      padding: '20px',
      overflowX: 'hidden', // Prevent horizontal scroll on the backdrop
      overflowY: 'auto' // Allow vertical scroll if modal is too tall
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '900px',
        maxHeight: '90vh',
        width: '100%',
        overflowY: 'auto',
        overflowX: 'hidden', // Prevent horizontal scroll
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        boxSizing: 'border-box' // Include padding in width calculation
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '20px',
          borderBottom: '1px solid #f3f4f6',
          paddingBottom: '16px'
        }}>
          <div>
            <h3 style={{ 
              margin: 0, 
              color: '#1f2937',
              fontSize: '1.25rem',
              fontWeight: '600'
            }}>
              📋 Log Details & Route Debugging
            </h3>
            <div style={{ 
              fontSize: '0.875rem', 
              color: '#6b7280', 
              marginTop: '4px' 
            }}>
              Route: {getRoutePattern(log.path || log.url)}
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{ 
              background: 'none', 
              border: 'none', 
              fontSize: '24px', 
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '6px',
              color: '#6b7280',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#f3f4f6'}
            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
          >
            <FiX />
          </button>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e5e7eb',
          marginBottom: '20px'
        }}>
          {[
            { id: 'details', label: 'Log Details', icon: FiActivity },
            { id: 'route-debug', label: 'Route Debug', icon: FiCode },
            { id: 'related-logs', label: 'Related Logs', icon: FiClock },
            { id: 'performance', label: 'Performance', icon: FiAlertTriangle },
            { id: 'terminal', label: 'Route Terminal', icon: FiTerminal }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              style={{
                padding: '12px 16px',
                background: activeTab === id ? '#f3f4f6' : 'transparent',
                border: 'none',
                borderBottom: activeTab === id ? '2px solid #4f46e5' : '2px solid transparent',
                color: activeTab === id ? '#4f46e5' : '#6b7280',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '14px',
                fontWeight: activeTab === id ? '600' : '400',
                transition: 'all 0.2s ease'
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
        
        {/* Tab Content */}
        <div style={{ overflowX: 'hidden', maxWidth: '100%' }}>
          {activeTab === 'details' && renderDetailsTab()}
          {activeTab === 'route-debug' && renderRouteDebugTab()}
          {activeTab === 'related-logs' && renderRelatedLogsTab()}
          {activeTab === 'performance' && renderPerformanceTab()}
          {activeTab === 'terminal' && renderTerminalTab()}
        </div>
      </div>
    </div>
  );

  function renderDetailsTab() {
    return (
      <div style={{ display: 'grid', gap: '20px', overflowX: 'hidden', maxWidth: '100%' }}>
          {/* Basic Info */}
          <div style={{ 
            background: '#f9fafb', 
            padding: '16px', 
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden' // Prevent any overflow
          }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '1rem' }}>Request Information</h4>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
              gap: '12px', 
              overflow: 'hidden', // No overflow
              width: '100%',
              maxWidth: '100%',
              boxSizing: 'border-box'
            }}>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Timestamp:</strong>
                <div style={{ marginTop: '4px' }}>{format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}</div>
              </div>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Request ID:</strong>
                <div style={{ 
                  marginTop: '4px', 
                  fontFamily: 'monospace', 
                  fontSize: '0.875rem',
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  maxWidth: '100%'
                }}>{log.id}</div>
              </div>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Method:</strong>
                <div style={{ marginTop: '4px' }}>
                  <span style={{ 
                    background: '#4c51bf', 
                    color: 'white', 
                    padding: '2px 8px', 
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: '500'
                  }}>
                    {log.method}
                  </span>
                </div>
              </div>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Status Code:</strong>
                <div style={{ marginTop: '4px' }}>
                  <span style={{ 
                    background: log.statusCode >= 400 ? '#ef4444' : log.statusCode >= 300 ? '#f59e0b' : '#10b981',
                    color: 'white', 
                    padding: '2px 8px', 
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: '500'
                  }}>
                    {log.statusCode}
                  </span>
                </div>
              </div>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Response Time:</strong>
                <div style={{ marginTop: '4px' }}>{log.responseTime}ms</div>
              </div>
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>IP Address:</strong>
                <div style={{ 
                  marginTop: '4px', 
                  fontFamily: 'monospace', 
                  fontSize: '0.875rem',
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  maxWidth: '100%'
                }}>{log.ip}</div>
              </div>
            </div>
          </div>

          {/* URL */}
          <div>
            <strong style={{ color: '#374151', fontSize: '1rem' }}>🔗 URL:</strong>
            <div style={{ 
              marginTop: '8px',
              background: '#f3f4f6', 
              padding: '12px', 
              borderRadius: '6px',
              fontFamily: 'monospace',
              fontSize: '0.875rem',
              wordBreak: 'break-word',
              overflowWrap: 'break-word',
              maxWidth: '100%'
            }}>
              {log.url}
            </div>
          </div>

          {/* cURL Command */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong style={{ color: '#374151', fontSize: '1rem' }}>⚡ cURL Command:</strong>
              <button
                onClick={copyCurlToClipboard}
                style={{
                  background: copiedCurl ? '#10b981' : '#4f46e5',
                  color: 'white',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  transition: 'background-color 0.2s'
                }}
              >
                <FiCopy size={12} />
                {copiedCurl ? 'Copied!' : 'Copy cURL'}
              </button>
            </div>
            <pre style={{ 
              background: '#1f2937', 
              color: '#f9fafb',
              padding: '16px', 
              borderRadius: '6px', 
              overflowX: 'hidden',
              overflowY: 'auto',
              fontSize: '0.75rem',
              fontFamily: 'Consolas, Monaco, "Courier New", monospace',
              border: '1px solid #374151',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              overflowWrap: 'break-word',
              maxWidth: '100%',
              boxSizing: 'border-box'
            }}>
              {generateCurlCommand()}
            </pre>
          </div>

          {/* User Agent */}
          {log.userAgent && (
            <div>
              <strong style={{ color: '#374151', fontSize: '1rem' }}>🌐 User Agent:</strong>
              <div style={{ 
                marginTop: '8px',
                background: '#f3f4f6', 
                padding: '12px', 
                borderRadius: '6px',
                fontSize: '0.875rem',
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                maxWidth: '100%'
              }}>
                {log.userAgent}
              </div>
            </div>
          )}
          
          {/* Query Parameters */}
          {log.query && Object.keys(log.query).length > 0 && (
            <div>
              <strong style={{ color: '#374151', fontSize: '1rem' }}>🔍 Query Parameters:</strong>
              <pre style={{ 
                background: '#f3f4f6', 
                padding: '12px', 
                borderRadius: '6px', 
                overflowX: 'hidden',
                overflowY: 'auto',
                fontSize: '0.875rem',
                marginTop: '8px',
                border: '1px solid #e5e7eb',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}>
                {JSON.stringify(log.query, null, 2)}
              </pre>
            </div>
          )}
          
          {/* Request Body */}
          {log.requestBody && (
            <div>
              <strong style={{ color: '#374151', fontSize: '1rem' }}>📤 Request Body:</strong>
              <pre style={{ 
                background: '#f3f4f6', 
                padding: '12px', 
                borderRadius: '6px', 
                overflowX: 'hidden',
                overflowY: 'auto',
                fontSize: '0.875rem',
                marginTop: '8px',
                border: '1px solid #e5e7eb',
                maxHeight: '300px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}>
                {JSON.stringify(log.requestBody, null, 2)}
              </pre>
            </div>
          )}
          
          {/* Response Body */}
          {log.responseBody && (
            <div>
              <strong style={{ color: '#374151', fontSize: '1rem' }}>📥 Response Body:</strong>
              <pre style={{ 
                background: '#f3f4f6', 
                padding: '12px', 
                borderRadius: '6px', 
                overflowX: 'hidden',
                overflowY: 'auto',
                fontSize: '0.875rem',
                marginTop: '8px',
                border: '1px solid #e5e7eb',
                maxHeight: '300px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}>
                {typeof log.responseBody === 'string' ? log.responseBody : JSON.stringify(log.responseBody, null, 2)}
              </pre>
            </div>
          )}
          
          {/* Error Details */}
          {log.error && (
            <div>
              <strong style={{ color: '#dc2626', fontSize: '1rem' }}>❌ Error Details:</strong>
              <pre style={{ 
                background: '#fef2f2', 
                padding: '12px', 
                borderRadius: '6px', 
                overflowX: 'hidden',
                overflowY: 'auto',
                fontSize: '0.875rem',
                marginTop: '8px',
                color: '#dc2626',
                border: '1px solid #fecaca',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}>
                {JSON.stringify(log.error, null, 2)}
              </pre>
            </div>
          )}
        </div>
      );
    }

  function renderRouteDebugTab() {
    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          <FiCode size={24} style={{ marginBottom: '12px' }} />
          <p>Loading route debug information...</p>
        </div>
      );
    }

    if (!routeDebugInfo) {
      return (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          <FiCode size={24} style={{ marginBottom: '12px' }} />
          <p>No route debug information available</p>
        </div>
      );
    }

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        {/* Route Summary */}
        <div style={{ 
          background: '#f9fafb', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '1rem' }}>
            🎯 Route Analysis: {routeDebugInfo.route}
          </h4>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
            gap: '12px'
          }}>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Requests:</strong>
              <div style={{ marginTop: '4px', color: '#1f2937' }}>{routeDebugInfo.summary?.totalRequests || 0}</div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Success Rate:</strong>
              <div style={{ 
                marginTop: '4px', 
                color: (routeDebugInfo.summary?.successRate || 0) > 95 ? '#10b981' : '#ef4444',
                fontWeight: '600'
              }}>
                {routeDebugInfo.summary?.successRate || 0}%
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Avg Response:</strong>
              <div style={{ 
                marginTop: '4px',
                color: (routeDebugInfo.summary?.averageResponseTime || 0) > 1000 ? '#ef4444' : '#10b981'
              }}>
                {routeDebugInfo.summary?.averageResponseTime || 0}ms
              </div>
            </div>
          </div>
        </div>

        {/* Error Analysis */}
        {routeDebugInfo.errorAnalysis?.totalErrors > 0 && (
          <div style={{ 
            background: '#fef2f2', 
            padding: '16px', 
            borderRadius: '8px',
            border: '1px solid #fecaca'
          }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#dc2626', fontSize: '1rem' }}>
              🚨 Error Analysis ({routeDebugInfo.errorAnalysis.totalErrors} total)
            </h4>
            
            {/* Error by Status */}
            {routeDebugInfo.errorAnalysis?.errorTypes && Object.keys(routeDebugInfo.errorAnalysis.errorTypes).length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Errors by Status Code:</strong>
                <div style={{ marginTop: '8px' }}>
                  {Object.entries(routeDebugInfo.errorAnalysis.errorTypes).map(([status, count]) => (
                    <span key={status} style={{
                      display: 'inline-block',
                      margin: '4px 8px 4px 0',
                      padding: '4px 8px',
                      background: getStatusColor(parseInt(status)),
                      color: 'white',
                      borderRadius: '4px',
                      fontSize: '0.75rem'
                    }}>
                      {status}: {count}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Common Error Messages */}
            {routeDebugInfo.errorAnalysis?.errorRoutes && routeDebugInfo.errorAnalysis.errorRoutes.length > 0 && (
              <div>
                <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Recent Errors:</strong>
                <div style={{ marginTop: '8px' }}>
                  {routeDebugInfo.errorAnalysis.errorRoutes.slice(0, 5).map((error, index) => (
                    <div key={index} style={{
                      padding: '4px 8px',
                      marginBottom: '4px',
                      background: '#fef2f2',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      color: '#dc2626'
                    }}>
                      {error.statusCode} - {error.method} {error.path}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Request Patterns */}
        <div style={{ 
          background: '#f0f9ff', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #bae6fd'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#0369a1', fontSize: '1rem' }}>
            📊 Request Patterns
          </h4>
          
          {/* Method Distribution */}
          {routeDebugInfo.patterns?.methodDistribution && Object.keys(routeDebugInfo.patterns.methodDistribution).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Methods:</strong>
              <div style={{ marginTop: '8px' }}>
                {Object.entries(routeDebugInfo.patterns.methodDistribution).map(([method, count]) => (
                  <span key={method} style={{
                    display: 'inline-block',
                    margin: '4px 8px 4px 0',
                    padding: '4px 8px',
                    background: '#3b82f6',
                    color: 'white',
                    borderRadius: '4px',
                    fontSize: '0.75rem'
                  }}>
                    {method}: {count}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Hourly Distribution */}
          {routeDebugInfo.patterns?.hourlyDistribution && Object.keys(routeDebugInfo.patterns.hourlyDistribution).length > 0 && (
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Peak Hours:</strong>
              <div style={{ marginTop: '8px', fontSize: '0.75rem' }}>
                {Object.entries(routeDebugInfo.patterns.hourlyDistribution)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 5)
                  .map(([hour, count]) => (
                    <span key={hour} style={{
                      display: 'inline-block',
                      margin: '2px 6px 2px 0',
                      color: '#374151'
                    }}>
                      {hour}:00 ({count})
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderRelatedLogsTab() {
    return (
      <div>
        <h4 style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '1rem' }}>
          🔗 Recent Logs for Route: {getRoutePattern(log.path || log.url)}
        </h4>
        
        {relatedLogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <FiClock size={24} style={{ marginBottom: '12px' }} />
            <p>No related logs found for this route</p>
          </div>
        ) : (
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {relatedLogs.map((relatedLog, index) => (
              <div key={relatedLog.id || index} style={{
                padding: '12px',
                marginBottom: '8px',
                background: relatedLog.id === log.id ? '#e0f2fe' : '#f9fafb',
                border: relatedLog.id === log.id ? '2px solid #0ea5e9' : '1px solid #e5e7eb',
                borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <span style={{
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      background: getStatusColor(relatedLog.statusCode),
                      color: 'white'
                    }}>
                      {relatedLog.statusCode}
                    </span>
                    <span style={{
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      background: '#e5e7eb',
                      color: '#374151'
                    }}>
                      {relatedLog.method}
                    </span>
                    <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      {relatedLog.responseTime}ms
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                    {format(new Date(relatedLog.timestamp), 'MM-dd HH:mm:ss')}
                  </span>
                </div>
                
                {relatedLog.error && (
                  <div style={{
                    marginTop: '8px',
                    padding: '8px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    color: '#dc2626'
                  }}>
                    Error: {relatedLog.error.message}
                  </div>
                )}

                {relatedLog.id === log.id && (
                  <div style={{
                    marginTop: '8px',
                    fontSize: '0.75rem',
                    color: '#0ea5e9',
                    fontWeight: '600'
                  }}>
                    👆 Current Log
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderPerformanceTab() {
    if (!routeDebugInfo) {
      return (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          <FiAlertTriangle size={24} style={{ marginBottom: '12px' }} />
          <p>Performance data not available</p>
        </div>
      );
    }

    const currentLogPerformance = {
      responseTime: log.responseTime || 0,
      status: log.statusCode,
      method: log.method,
      timestamp: log.timestamp
    };

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        {/* Current Request Performance */}
        <div style={{ 
          background: '#f9fafb', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '1rem' }}>
            ⚡ Current Request Performance
          </h4>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', 
            gap: '12px'
          }}>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Response Time:</strong>
              <div style={{ 
                marginTop: '4px', 
                color: currentLogPerformance.responseTime > 1000 ? '#ef4444' : '#10b981',
                fontWeight: '600',
                fontSize: '1.1rem'
              }}>
                {currentLogPerformance.responseTime}ms
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Status:</strong>
              <div style={{ marginTop: '4px' }}>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  background: getStatusColor(currentLogPerformance.status),
                  color: 'white'
                }}>
                  {currentLogPerformance.status}
                </span>
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Method:</strong>
              <div style={{ marginTop: '4px', color: '#374151', fontWeight: '500' }}>
                {currentLogPerformance.method}
              </div>
            </div>
          </div>
        </div>

        {/* Route Performance Comparison */}
        <div style={{ 
          background: '#fef7ff', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #e879f9'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#a21caf', fontSize: '1rem' }}>
            📈 Route Performance Comparison
          </h4>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
            gap: '12px'
          }}>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Route Average:</strong>
              <div style={{ marginTop: '4px', color: '#374151', fontWeight: '600' }}>
                {routeDebugInfo.summary.averageResponseTime}ms
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Comparison:</strong>
              <div style={{ marginTop: '4px' }}>
                {currentLogPerformance.responseTime > routeDebugInfo.summary.averageResponseTime ? (
                  <span style={{ color: '#ef4444', fontWeight: '600' }}>
                    +{Math.round(((currentLogPerformance.responseTime - routeDebugInfo.summary.averageResponseTime) / routeDebugInfo.summary.averageResponseTime) * 100)}% slower
                  </span>
                ) : (
                  <span style={{ color: '#10b981', fontWeight: '600' }}>
                    {Math.round(((routeDebugInfo.summary.averageResponseTime - currentLogPerformance.responseTime) / routeDebugInfo.summary.averageResponseTime) * 100)}% faster
                  </span>
                )}
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Requests:</strong>
              <div style={{ marginTop: '4px', color: '#374151' }}>
                {routeDebugInfo.summary.totalRequests}
              </div>
            </div>
          </div>
        </div>

        {/* Performance Insights */}
        <div style={{ 
          background: '#fff7ed', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #fed7aa'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#ea580c', fontSize: '1rem' }}>
            🎯 Performance Insights
          </h4>
          <div style={{ fontSize: '0.875rem', color: '#374151', lineHeight: '1.6' }}>
            {currentLogPerformance.responseTime > 1000 && (
              <div style={{ marginBottom: '8px', color: '#ef4444' }}>
                ⚠️ This request is slow (>1s). Consider optimization.
              </div>
            )}
            {currentLogPerformance.status >= 400 && (
              <div style={{ marginBottom: '8px', color: '#ef4444' }}>
                ❌ This request failed. Check error details in the Log Details tab.
              </div>
            )}
            {currentLogPerformance.responseTime < routeDebugInfo.summary.averageResponseTime * 0.5 && (
              <div style={{ marginBottom: '8px', color: '#10b981' }}>
                ✅ This request performed well - faster than average.
              </div>
            )}
            <div style={{ color: '#6b7280' }}>
              Route success rate: {routeDebugInfo.summary.successRate}%
              {routeDebugInfo.summary.successRate < 95 && (
                <span style={{ color: '#ef4444', marginLeft: '8px' }}>
                  (Consider investigating frequent errors)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderTerminalTab() {
    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ 
          background: '#f9fafb', 
          padding: '16px', 
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '1rem' }}>
            🖥️ Route Terminal Logs
          </h4>
          <p style={{ margin: '0 0 16px 0', color: '#6b7280', fontSize: '0.875rem' }}>
            Real-time terminal view of route-specific logs. Monitor your route activity and identify failures instantly.
          </p>
          
          <RouteTerminal 
            route={getRoutePattern(log.path || log.url)}
            requestId={log.id}
            logs={routeTerminalLogs}
          />

          {/* Additional Terminal Stats */}
          <div style={{ 
            marginTop: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '12px',
            padding: '12px',
            backgroundColor: '#ffffff',
            borderRadius: '6px',
            border: '1px solid #e5e7eb'
          }}>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.75rem' }}>Total Logs:</strong>
              <div style={{ color: '#1f2937', fontWeight: '600' }}>{routeTerminalLogs.length}</div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.75rem' }}>Errors:</strong>
              <div style={{ 
                color: routeTerminalLogs.filter(l => l.statusCode >= 400).length > 0 ? '#ef4444' : '#10b981',
                fontWeight: '600' 
              }}>
                {routeTerminalLogs.filter(l => l.statusCode >= 400).length}
              </div>
            </div>
            <div>
              <strong style={{ color: '#6b7280', fontSize: '0.75rem' }}>Last Activity:</strong>
              <div style={{ color: '#1f2937', fontSize: '0.875rem' }}>
                {routeTerminalLogs.length > 0 ? 
                  format(new Date(routeTerminalLogs[0].timestamp), 'HH:mm:ss') : 
                  'No activity'
                }
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button
              onClick={() => {
                // Refresh terminal logs
                const route = log.path || log.url;
                monitoringApi.getRouteLogs(route, { limit: 50 })
                  .then(res => setRouteTerminalLogs(res.logs || []))
                  .catch(console.error);
              }}
              style={{
                padding: '6px 12px',
                backgroundColor: '#4f46e5',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              🔄 Refresh Logs
            </button>
            <button
              onClick={() => {
                const route = log.path || log.url;
                const terminalData = `Route: ${route}\nLogs: ${routeTerminalLogs.length}\n\n${routeTerminalLogs.map(l => 
                  `[${format(new Date(l.timestamp), 'HH:mm:ss')}] ${l.method} ${l.statusCode} ${l.path} (${l.responseTime}ms)`
                ).join('\n')}`;
                navigator.clipboard.writeText(terminalData);
              }}
              style={{
                padding: '6px 12px',
                backgroundColor: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              📋 Copy Logs
            </button>
          </div>
        </div>
      </div>
    );
  }
};

export default LogDetailModal; 