import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  FiFilter, 
  FiSearch, 
  FiDownload, 
  FiEye,
  FiClock,
  FiMonitor,
  FiAlertTriangle,
  FiInfo,
  FiX,
  FiCheck,
  FiCalendar,
  FiChevronUp,
  FiChevronDown,
  FiDatabase
} from 'react-icons/fi';
import { format } from 'date-fns';
import { monitoringApi } from '../utils/api';

const LogViewer = ({ initialLogs, onRefresh, onLogSelect, selectedInstance, currentInstance, isLevel3Monitoring }) => {
  const [logs, setLogs] = useState(initialLogs?.logs || []);
  const [total, setTotal] = useState(initialLogs?.total || 0);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    level: '',
    method: '',
    status: '',
    startDate: '',
    endDate: '',
    limit: 1000  // Increased from 50 to 1000
  });
  const [sortConfig, setSortConfig] = useState({
    key: 'timestamp',
    direction: 'desc'
  });
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [offset, setOffset] = useState(0); // Add pagination offset
  const [hasMore, setHasMore] = useState(true); // Track if more logs are available
  const [showErrorsOnly, setShowErrorsOnly] = useState(false); // Toggle for error logs only
  const eventSourceRef = useRef(null);
  const refreshTimeoutRef = useRef(null);
  const fetchingRef = useRef(false);

  const handleSort = (key) => {
    setSortConfig(prev => {
      const newDirection = prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc';
      return { key, direction: newDirection };
    });
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return <FiChevronDown style={{ opacity: 0.3 }} size={14} />;
    }
    
    return sortConfig.direction === 'asc' 
      ? <FiChevronUp size={14} style={{ color: '#10b981' }} />
      : <FiChevronDown size={14} style={{ color: '#ef4444' }} />;
  };

  const fetchLogs = useCallback(async (isLoadMore = false) => {
    if (fetchingRef.current) return;
    
    fetchingRef.current = true;
    setLoading(true);
    
    try {
      const params = {
        ...filters,
        sortBy: sortConfig.key,
        sortOrder: sortConfig.direction,
        offset: isLoadMore ? offset : 0, // Use offset for pagination
        ...(selectedInstance !== 'all' && isLevel3Monitoring ? { instanceId: selectedInstance } : {})
      };
      
      // Use error logs endpoint if showErrorsOnly is true
      const endpoint = showErrorsOnly ? '/logs/errors' : '/logs';
      const result = await monitoringApi.getLogs(params, endpoint);
      
      if (isLoadMore) {
        // Append new logs to existing ones
        setLogs(prev => [...prev, ...(result.logs || [])]);
        setOffset(prev => prev + (result.logs?.length || 0));
      } else {
        // Replace logs for new searches/filters
        setLogs(result.logs || []);
        setOffset(result.logs?.length || 0);
      }
      
      setTotal(result.total || 0);
      setHasMore(result.hasMore !== false); // Check if more logs are available
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [filters, sortConfig, selectedInstance, isLevel3Monitoring, offset, showErrorsOnly]);

  // Load more logs function
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchLogs(true);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    
    // Add a small delay for search to avoid too many API calls
    if (key === 'search') {
      // Clear any existing timeout
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
      // Add a 300ms delay for search
      refreshTimeoutRef.current = setTimeout(() => {
        fetchLogs();
      }, 300);
    }
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      level: '',
      method: '',
      status: '',
      startDate: '',
      endDate: '',
      limit: 1000
    });
    setOffset(0); // Reset pagination
    setHasMore(true); // Reset hasMore flag
  };

  const handleExport = async (format) => {
    try {
      const data = await monitoringApi.exportLogs(format);
      const blob = new Blob([data], { 
        type: format === 'csv' ? 'text/csv' : 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `logs.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const toggleRealTime = () => {
    setRealTimeEnabled(prev => !prev);
  };

  useEffect(() => {
    if (!realTimeEnabled) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    // Check if API is initialized
    if (!monitoringApi.isReady()) {
      console.log('⏳ Waiting for API initialization in LogViewer...');
      return;
    }

    console.log('🔌 Setting up log stream...');
    const eventSource = monitoringApi.createLogStream();
    eventSourceRef.current = eventSource;
    console.log('🔌 Log stream EventSource created');

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'log') {
        if (refreshTimeoutRef.current) {
          clearTimeout(refreshTimeoutRef.current);
        }
        refreshTimeoutRef.current = setTimeout(() => {
          fetchLogs();
        }, 1000);
      } else if (data.type === 'cleared') {
        setLogs([]);
        setTotal(0);
      }
    };

    eventSource.onerror = (error) => {
      console.error('EventSource connection error:', error);
      setRealTimeEnabled(false);
    };

    return () => {
      eventSource.close();
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [realTimeEnabled, filters.limit, fetchLogs]);

  const getLogIcon = (level) => {
    switch (level) {
      case 'error': return <FiX style={{ color: '#ef4444' }} />;
      case 'warn': return <FiAlertTriangle style={{ color: '#f59e0b' }} />;
      case 'success': return <FiCheck style={{ color: '#10b981' }} />;
      default: return <FiInfo style={{ color: '#3b82f6' }} />;
    }
  };

  const getStatusColor = (statusCode) => {
    if (statusCode >= 500) return '#ef4444';
    if (statusCode >= 400) return '#f59e0b';
    if (statusCode >= 300) return '#3b82f6';
    return '#10b981';
  };

  const formatResponseTime = (time) => {
    if (time < 1000) return `${time}ms`;
    return `${(time / 1000).toFixed(2)}s`;
  };

  return (
    <div 
      className="card enhanced-log-viewer"
      style={{
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        borderRadius: '16px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid rgba(255, 255, 255, 0.2)'
      }}
    >
      <div className="card-header">
        <h3 style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          margin: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiMonitor size={20} />
            Application Logs
          </div>
          <span style={{ 
            background: '#f3f4f6', 
            color: '#6b7280', 
            padding: '2px 8px', 
            borderRadius: '12px', 
            fontSize: '0.75rem'
          }}>
            Total Logs: {total} {logs.debug?.dataSource && `(${logs.debug.dataSource})`}
          </span>
        </h3>
      </div>
      
      <div className="card-content">
        <div className="filters">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
            <FiSearch size={16} style={{ color: '#6b7280' }} />
            <input
              type="text"
              placeholder="Search URL, Request Body, Response Body..."
              className="filter-input"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              style={{ flex: 1 }}
              title="Search in URL, Request Body, Response Body, User Agent, IP, and Log ID"
            />
          </div>
          
          <select
            className="filter-select"
            value={filters.level}
            onChange={(e) => handleFilterChange('level', e.target.value)}
          >
            <option value="">All Levels</option>
            <option value="error">Error</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
          </select>
          
          <select
            className="filter-select"
            value={filters.method}
            onChange={(e) => handleFilterChange('method', e.target.value)}
          >
            <option value="">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
            <option value="PATCH">PATCH</option>
            <option value="OPTIONS">OPTIONS</option>
          </select>
          
          <select
            className="filter-select"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            <option value="2">2xx Success</option>
            <option value="3">3xx Redirect</option>
            <option value="4">4xx Client Error</option>
            <option value="5">5xx Server Error</option>
          </select>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <FiCalendar size={14} style={{ color: '#6b7280' }} />
            <input
              type="datetime-local"
              className="filter-input"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              placeholder="Start Date"
              style={{ width: '160px' }}
            />
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <FiCalendar size={14} style={{ color: '#6b7280' }} />
            <input
              type="datetime-local"
              className="filter-input"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              placeholder="End Date"
              style={{ width: '160px' }}
            />
          </div>
          
          <button className="btn btn-secondary" onClick={clearFilters}>
            <FiFilter size={14} />
            Clear
          </button>
          
          <button 
            className={`btn ${showErrorsOnly ? 'btn-danger' : 'btn-secondary'}`}
            onClick={() => {
              setShowErrorsOnly(!showErrorsOnly);
              setOffset(0); // Reset pagination when switching
              setHasMore(true);
            }}
            title="Show only error logs"
          >
            <FiAlertTriangle size={14} />
            {showErrorsOnly ? 'All Logs' : 'Errors Only'}
          </button>
          
          <button 
            className="btn btn-secondary"
            onClick={() => {
              // Filter out console and monitoring logs from current view
              const filteredLogs = logs.filter(log => {
                const url = log.url || log.path || '';
                const excludedRoutes = ['/monitoring', '/console', '/health', '/ping', '/favicon.ico', '/robots.txt'];
                return !excludedRoutes.some(route => url.startsWith(route) || url.includes(route));
              });
              setLogs(filteredLogs);
              setTotal(filteredLogs.length);
            }}
            title="Remove console and monitoring logs from current view"
          >
            <FiFilter size={14} />
            Clean Console
          </button>
        </div>

        {/* Debug Information */}
        {logs.debug && (
          <div style={{ 
            background: '#f8fafc', 
            border: '1px solid #e2e8f0', 
            borderRadius: '8px', 
            padding: '12px', 
            marginBottom: '16px',
            fontSize: '0.875rem',
            color: '#64748b'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span><strong>Debug Info:</strong></span>
              <span>Source: {logs.debug.dataSource}</span>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
              <span>Memory: {logs.debug.memoryLogs}</span>
              <span>Archive: {logs.debug.archivedLogs}</span>
              <span>Database: {logs.debug.databaseLogs}</span>
            </div>
            {logs.debug.dataSource === 'memory' && logs.debug.databaseLogs !== 'N/A' && (
              <div style={{ marginTop: '8px', color: '#ef4444', fontSize: '0.75rem' }}>
                ⚠️ Showing memory logs ({logs.debug.memoryLogs + logs.debug.archivedLogs}) instead of database logs ({logs.debug.databaseLogs})
              </div>
            )}
          </div>
        )}

        {/* Error Statistics */}
        {showErrorsOnly && logs.errorStats && (
          <div style={{ 
            background: '#fef2f2', 
            border: '1px solid #fecaca', 
            borderRadius: '8px', 
            padding: '12px', 
            marginBottom: '16px',
            fontSize: '0.875rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: '600', color: '#dc2626' }}>🚨 Error Statistics</span>
              <span style={{ color: '#dc2626' }}>Total Errors: {logs.errorStats.totalErrors}</span>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '8px' }}>
              <span>Server Errors: {logs.errorStats.errorTypes.server || 0}</span>
              <span>Client Errors: {logs.errorStats.errorTypes.client || 0}</span>
            </div>
            {logs.errorStats.topErrorRoutes && logs.errorStats.topErrorRoutes.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <span style={{ fontWeight: '500', color: '#dc2626' }}>Top Error Routes:</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                  {logs.errorStats.topErrorRoutes.slice(0, 5).map((route, index) => (
                    <span key={index} style={{
                      background: '#fee2e2',
                      color: '#dc2626',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '0.75rem'
                    }}>
                      {route.route}: {route.count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instance Indicator */}
        {isLevel3Monitoring && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            marginBottom: '16px',
            padding: '8px 12px',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderRadius: '8px',
            border: '1px solid rgba(16, 185, 129, 0.2)'
          }}>
            <FiMonitor size={16} style={{ color: '#10b981' }} />
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#10b981' }}>
              {selectedInstance === 'all' ? 'All Instances' : `Instance: ${currentInstance?.name || selectedInstance}`}
            </span>
            {selectedInstance !== 'all' && currentInstance && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px',
                padding: '2px 6px',
                backgroundColor: '#10b981',
                borderRadius: '4px',
                fontSize: '10px',
                color: 'white',
                fontWeight: '600'
              }}>
                <div style={{ 
                  width: '6px', 
                  height: '6px', 
                  borderRadius: '50%', 
                  backgroundColor: 'white',
                  animation: 'pulse 2s infinite'
                }}></div>
                LIVE
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <button 
            className={`btn ${realTimeEnabled ? 'btn-danger' : 'btn-success'}`}
            onClick={toggleRealTime}
          >
            <FiClock size={14} />
            {realTimeEnabled ? 'Stop Real-time' : 'Start Real-time'}
          </button>
          
          <button className="btn btn-secondary" onClick={() => handleExport('json')}>
            <FiDownload size={14} />
            Export JSON
          </button>
          
          <button className="btn btn-secondary" onClick={() => handleExport('csv')}>
            <FiDownload size={14} />
            Export CSV
          </button>
        </div>

        {loading && (
          <div className="loading-message">Loading logs...</div>
        )}

        <div style={{ 
          maxHeight: '70vh', 
          overflowY: 'auto', 
          overflowX: 'auto',
          border: '1px solid #e2e8f0', 
          borderRadius: '12px', 
          boxShadow: '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          width: '100%',
          maxWidth: '100%'
        }}>
          <table style={{ 
            width: '100%', 
            borderCollapse: 'collapse',
            minWidth: '800px',
            tableLayout: 'fixed'
          }}>
            <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('level')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    Level {getSortIcon('level')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('timestamp')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    Time {getSortIcon('timestamp')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('method')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    Method {getSortIcon('method')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('statusCode')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    Status {getSortIcon('statusCode')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('path')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    URL/Path {getSortIcon('path')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'left', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    userSelect: 'none',
                    borderRight: '1px solid #e2e8f0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                  onClick={() => handleSort('responseTime')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    Response {getSortIcon('responseTime')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '6px 12px', 
                    textAlign: 'center', 
                    fontWeight: '600',
                    fontSize: '0.75rem',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>
                    {loading ? 'Loading logs...' : 'No logs found'}
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr 
                    key={log.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      backgroundColor: index % 2 === 0 ? '#ffffff' : '#f8fafc'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e0f2fe'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#f8fafc'}
                    onClick={() => onLogSelect(log)}
                  >
                    <td style={{ padding: '6px 12px', borderRight: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {getLogIcon(log.level)}
                        <span style={{ fontSize: '0.75rem', textTransform: 'capitalize', fontWeight: '500' }}>
                          {log.level}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '6px 12px', borderRight: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.75rem', color: '#334155', fontFamily: 'monospace' }}>
                        {format(new Date(log.timestamp), 'MM-dd HH:mm:ss')}
                      </div>
                    </td>
                    <td style={{ padding: '6px 12px', borderRight: '1px solid #e2e8f0' }}>
                      <span style={{ 
                        padding: '2px 6px', 
                        borderRadius: '3px', 
                        fontSize: '0.7rem', 
                        fontWeight: '600',
                        backgroundColor: '#e2e8f0',
                        color: '#475569'
                      }}>
                        {log.method}
                      </span>
                    </td>
                    <td style={{ padding: '6px 12px', borderRight: '1px solid #e2e8f0' }}>
                      <span style={{ 
                        padding: '2px 6px', 
                        borderRadius: '3px', 
                        fontSize: '0.7rem', 
                        fontWeight: '600',
                        backgroundColor: getStatusColor(log.statusCode),
                        color: 'white'
                      }}>
                        {log.statusCode}
                      </span>
                    </td>
                    <td style={{ 
                      padding: '6px 12px', 
                      borderRight: '1px solid #e2e8f0',
                      maxWidth: '200px',
                      width: '200px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      <span style={{ fontSize: '0.75rem', color: '#1e293b' }}>
                        {log.path || log.url}
                      </span>
                    </td>
                    <td style={{ padding: '6px 12px', borderRight: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                        {formatResponseTime(log.responseTime)}
                      </span>
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'center' }}>
                      <FiEye size={14} style={{ color: '#64748b' }} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Load More Button */}
        {hasMore && logs.length > 0 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            marginTop: '16px',
            padding: '16px'
          }}>
            <button
              onClick={loadMore}
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                backgroundColor: loading ? '#f3f4f6' : '#ffffff',
                color: loading ? '#9ca3af' : '#374151',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s ease'
              }}
            >
              {loading ? (
                <>
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    border: '2px solid #d1d5db', 
                    borderTop: '2px solid #3b82f6', 
                    borderRadius: '50%', 
                    animation: 'spin 1s linear infinite' 
                  }} />
                  Loading...
                </>
              ) : (
                <>
                  <FiDownload size={16} />
                  Load More Logs ({total - logs.length} remaining)
                </>
              )}
            </button>
          </div>
        )}
        
        {/* No more logs message */}
        {!hasMore && logs.length > 0 && (
          <div style={{ 
            textAlign: 'center', 
            padding: '16px', 
            color: '#6b7280', 
            fontSize: '14px' 
          }}>
            No more logs to load
          </div>
        )}
      </div>
    </div>
  );
};

export default LogViewer; 