import React, { useState, useEffect } from 'react';
import { FiX, FiCopy, FiDownload, FiTerminal, FiActivity, FiBarChart2, FiInfo } from 'react-icons/fi';
import { format } from 'date-fns';
import { monitoringApi } from '../utils/api';

// Terminal component for displaying logs in a terminal-like interface
const RouteTerminal = ({ route, requestId, logs = [] }) => {
  const getLogTypeColor = (log) => {
    if (log.level === 'error') return '#ef4444';
    if (log.level === 'warn') return '#f59e0b';
    if (log.level === 'info') return '#10b981';
    return '#6366f1';
  };

  const formatLogEntry = (log) => {
    const timestamp = format(new Date(log.timestamp), 'HH:mm:ss.SSS');
    const method = log.method?.toUpperCase().padEnd(7) || 'GET   ';
    const status = log.statusCode?.toString().padStart(3) || '200';
    const duration = log.responseTime ? `${log.responseTime}ms` : '0ms';
    const path = log.path || log.url || '';
    
    return `[${timestamp}] ${method} ${status} ${path} (${duration})`;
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
      <div style={{
        backgroundColor: '#2d2d2d',
        padding: '8px 12px',
        borderBottom: '1px solid #333',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <FiTerminal size={14} />
        <span style={{ fontWeight: 'bold' }}>Route Terminal</span>
        <span style={{ color: '#888', fontSize: '11px' }}>
          {route} {requestId && `(${requestId})`}
        </span>
      </div>
      
      <div style={{
        height: '300px',
        overflowY: 'auto',
        padding: '12px',
        lineHeight: '1.4'
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#888', fontStyle: 'italic' }}>
            No logs available for this route
          </div>
        ) : (
          logs.map((log, index) => (
            <div key={index} style={{
              marginBottom: '4px',
              color: getLogTypeColor(log)
            }}>
              {formatLogEntry(log)}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const LogDetailModal = ({ log, onClose }) => {
  const [activeTab, setActiveTab] = useState('details');
  const [routeDebugInfo, setRouteDebugInfo] = useState(null);
  const [relatedLogs, setRelatedLogs] = useState([]);
  const [routeTerminalLogs, setRouteTerminalLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  // Get route pattern for grouping similar requests
  const getRoutePattern = (url) => {
    if (!url) return '';
    
    // Remove query parameters
    const path = url.split('?')[0];
    
    // Replace numeric IDs with :id pattern
    return path.replace(/\/(\d+)(?=\/|$)/g, '/:id');
  };

  // Load route-specific data when modal opens
  useEffect(() => {
    const loadRouteData = async () => {
      if (!log) return;
      
      setLoading(true);
      try {
        const requestId = log.id; // Use Request ID for precise matching
        const route = log.path || log.url;

        // Use route-based lookup since Request ID endpoints don't exist
        if (route) {
          try {
            const [debugInfo, routeLogs, terminalLogs] = await Promise.all([
              monitoringApi.getRouteDebugInfo(route).catch(() => null),
              monitoringApi.getRouteLogs(route, { limit: 10 }).catch(() => ({ logs: [] })),
              monitoringApi.getRouteLogs(route, { limit: 50 }).catch(() => ({ logs: [] }))
            ]);
            
            setRouteDebugInfo(debugInfo);
            setRelatedLogs(routeLogs.logs || []);
            setRouteTerminalLogs(terminalLogs.logs || []);
          } catch (error) {
            console.warn('Route lookup failed:', error);
          }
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
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        width: '90vw',
        maxWidth: '1200px',
        height: '80vh',
        maxHeight: '800px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.2)'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#f9fafb'
        }}>
          <div>
            <h2 style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '600',
              color: '#111827',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <FiInfo size={20} />
              Request Details
            </h2>
            <p style={{
              margin: '4px 0 0 0',
              fontSize: '14px',
              color: '#6b7280',
              fontFamily: 'monospace'
            }}>
              {log.method} {log.url} - {log.statusCode}
            </p>
          </div>
          
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6b7280',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px'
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
          backgroundColor: '#ffffff'
        }}>
          {[
            { id: 'details', label: 'Details', icon: FiInfo },
            { id: 'debug', label: 'Debug', icon: FiActivity },
            { id: 'related', label: 'Related Logs', icon: FiBarChart2 },
            { id: 'performance', label: 'Performance', icon: FiActivity },
            { id: 'terminal', label: 'Terminal', icon: FiTerminal }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: '12px 16px',
                border: 'none',
                background: activeTab === tab.id ? '#f3f4f6' : 'transparent',
                color: activeTab === tab.id ? '#111827' : '#6b7280',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: activeTab === tab.id ? '500' : '400',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                borderBottom: activeTab === tab.id ? '2px solid #3b82f6' : 'none'
              }}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{
          flex: 1,
          overflow: 'auto',
          padding: '24px'
        }}>
          {loading ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '200px',
              color: '#6b7280'
            }}>
              Loading...
            </div>
          ) : (
            <>
              {activeTab === 'details' && renderDetailsTab()}
              {activeTab === 'debug' && renderRouteDebugTab()}
              {activeTab === 'related' && renderRelatedLogsTab()}
              {activeTab === 'performance' && renderPerformanceTab()}
              {activeTab === 'terminal' && renderTerminalTab()}
            </>
          )}
        </div>
      </div>
    </div>
  );

  function renderDetailsTab() {
    return (
      <div>
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
            Request Information
          </h3>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
            marginBottom: '24px'
          }}>
            <div style={{
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Basic Info
              </h4>
              <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
                <div><strong>Method:</strong> {log.method}</div>
                <div><strong>URL:</strong> {log.url}</div>
                <div><strong>Status:</strong> 
                  <span style={{ color: getStatusColor(log.statusCode), fontWeight: '600' }}>
                    {log.statusCode}
                  </span>
                </div>
                <div><strong>Response Time:</strong> {log.responseTime || 0}ms</div>
                <div><strong>Timestamp:</strong> {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss.SSS')}</div>
              </div>
            </div>

            <div style={{
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Headers
              </h4>
              <div style={{ fontSize: '13px', lineHeight: '1.5', maxHeight: '150px', overflowY: 'auto' }}>
                {log.headers ? (
                  Object.entries(log.headers).map(([key, value]) => (
                    <div key={key} style={{ marginBottom: '4px' }}>
                      <strong>{key}:</strong> {String(value)}
                    </div>
                  ))
                ) : (
                  <div style={{ color: '#6b7280', fontStyle: 'italic' }}>No headers</div>
                )}
              </div>
            </div>
          </div>

          {/* Request Body */}
          {log.requestBody && (
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Request Body
              </h4>
              <pre style={{
                backgroundColor: '#1f2937',
                color: '#f9fafb',
                padding: '12px',
                borderRadius: '6px',
                fontSize: '12px',
                overflow: 'auto',
                maxHeight: '200px'
              }}>
                {typeof log.requestBody === 'string' 
                  ? log.requestBody 
                  : JSON.stringify(log.requestBody, null, 2)
                }
              </pre>
            </div>
          )}

          {/* Response Body */}
          {log.responseBody && (
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Response Body
              </h4>
              <pre style={{
                backgroundColor: '#1f2937',
                color: '#f9fafb',
                padding: '12px',
                borderRadius: '6px',
                fontSize: '12px',
                overflow: 'auto',
                maxHeight: '200px'
              }}>
                {typeof log.responseBody === 'string' 
                  ? log.responseBody 
                  : JSON.stringify(log.responseBody, null, 2)
                }
              </pre>
            </div>
          )}

          {/* cURL Command */}
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px'
            }}>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                cURL Command
              </h4>
              <button
                onClick={copyCurlToClipboard}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  backgroundColor: copiedCurl ? '#10b981' : '#ffffff',
                  color: copiedCurl ? '#ffffff' : '#374151',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500'
                }}
              >
                <FiCopy size={14} />
                {copiedCurl ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre style={{
              backgroundColor: '#f9fafb',
              border: '1px solid #e5e7eb',
              padding: '12px',
              borderRadius: '6px',
              fontSize: '12px',
              overflow: 'auto',
              maxHeight: '150px',
              fontFamily: 'monospace'
            }}>
              {generateCurlCommand()}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  function renderRouteDebugTab() {
    return (
      <div>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
          Route Debug Information
        </h3>
        
        {routeDebugInfo ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px'
          }}>
            <div style={{
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Route Metrics
              </h4>
              <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
                <div><strong>Route:</strong> {routeDebugInfo.route}</div>
                <div><strong>Total Requests:</strong> {routeDebugInfo.metrics?.totalRequests || 0}</div>
                <div><strong>Average Response Time:</strong> {routeDebugInfo.metrics?.averageResponseTime || 0}ms</div>
              </div>
            </div>

            <div style={{
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Debug Info
              </h4>
              <pre style={{
                backgroundColor: '#1f2937',
                color: '#f9fafb',
                padding: '12px',
                borderRadius: '6px',
                fontSize: '12px',
                overflow: 'auto',
                maxHeight: '200px'
              }}>
                {JSON.stringify(routeDebugInfo, null, 2)}
              </pre>
            </div>
          </div>
        ) : (
          <div style={{
            padding: '24px',
            textAlign: 'center',
            color: '#6b7280',
            fontStyle: 'italic'
          }}>
            No debug information available for this route
          </div>
        )}
      </div>
    );
  }

  function renderRelatedLogsTab() {
    return (
      <div>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
          Related Logs
        </h3>
        
        {relatedLogs.length > 0 ? (
          <div style={{
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '12px 16px',
              backgroundColor: '#f3f4f6',
              borderBottom: '1px solid #e5e7eb',
              fontSize: '14px',
              fontWeight: '600',
              color: '#374151'
            }}>
              {relatedLogs.length} related logs found
            </div>
            
            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {relatedLogs.map((relatedLog, index) => (
                <div key={index} style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid #e5e7eb',
                  fontSize: '13px',
                  lineHeight: '1.4'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '4px'
                  }}>
                    <span style={{
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: '600',
                      backgroundColor: getStatusColor(relatedLog.statusCode),
                      color: '#ffffff'
                    }}>
                      {relatedLog.statusCode}
                    </span>
                    <span style={{ fontWeight: '600' }}>{relatedLog.method}</span>
                    <span style={{ color: '#6b7280' }}>{relatedLog.url}</span>
                  </div>
                  <div style={{ color: '#6b7280', fontSize: '12px' }}>
                    {format(new Date(relatedLog.timestamp), 'yyyy-MM-dd HH:mm:ss.SSS')} - {relatedLog.responseTime || 0}ms
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{
            padding: '24px',
            textAlign: 'center',
            color: '#6b7280',
            fontStyle: 'italic'
          }}>
            No related logs found for this route
          </div>
        )}
      </div>
    );
  }

  function renderPerformanceTab() {
    return (
      <div>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
          Performance Analysis
        </h3>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div style={{
            padding: '16px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
              {log.responseTime || 0}ms
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase' }}>
              Response Time
            </div>
          </div>

          <div style={{
            padding: '16px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: getStatusColor(log.statusCode) }}>
              {log.statusCode}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase' }}>
              Status Code
            </div>
          </div>

          <div style={{
            padding: '16px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
              {log.size || 0}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase' }}>
              Response Size
            </div>
          </div>
        </div>

        {/* Performance Recommendations */}
        <div style={{
          padding: '16px',
          backgroundColor: '#fef3c7',
          borderRadius: '8px',
          border: '1px solid #f59e0b',
          marginBottom: '16px'
        }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
            Performance Recommendations
          </h4>
          <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#92400e' }}>
            {log.responseTime > 1000 && (
              <li>Response time is high. Consider optimizing database queries or caching.</li>
            )}
            {log.statusCode >= 400 && (
              <li>Request failed. Check server logs for error details.</li>
            )}
            {log.size > 1000000 && (
              <li>Response size is large. Consider pagination or data compression.</li>
            )}
            {!log.responseTime && (
              <li>No response time data available. Enable response time monitoring.</li>
            )}
          </ul>
        </div>
      </div>
    );
  }

  function renderTerminalTab() {
    return (
      <div>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
          Route Terminal
        </h3>
        
        <RouteTerminal 
          route={log.path || log.url}
          requestId={log.id}
          logs={routeTerminalLogs}
        />
      </div>
    );
  }
};

export default LogDetailModal; 