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
  FiChevronDown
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
    limit: 50
  });
  const [sortConfig, setSortConfig] = useState({
    key: 'timestamp',
    direction: 'desc'
  });
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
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

  const fetchLogs = useCallback(async () => {
    if (fetchingRef.current) return;
    
    fetchingRef.current = true;
    setLoading(true);
    
    try {
      const params = {
        ...filters,
        sortBy: sortConfig.key,
        sortOrder: sortConfig.direction,
        ...(selectedInstance !== 'all' && isLevel3Monitoring ? { instanceId: selectedInstance } : {})
      };
      
      const result = await monitoringApi.getLogs(params);
      
      setLogs(result.logs || []);
      setTotal(result.total || 0);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [filters, sortConfig, selectedInstance, isLevel3Monitoring]);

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
      limit: 50
    });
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
        <h3>
          <FiMonitor size={20} />
          Application Logs
          <span style={{ 
            background: '#f3f4f6', 
            color: '#6b7280', 
            padding: '2px 8px', 
            borderRadius: '12px', 
            fontSize: '0.75rem',
            marginLeft: 'auto'
          }}>
            Total Logs: {total}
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
        </div>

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
      </div>
    </div>
  );
};

export default LogViewer; 