import React, { useState, useEffect } from 'react';
import { FiServer, FiCpu, FiHardDrive, FiWifi, FiActivity, FiClock, FiAlertTriangle, FiInfo, FiCheckCircle } from 'react-icons/fi';

const SystemLogs = ({ metrics, selectedInstance, currentInstance, isLevel3Monitoring }) => {
  const [systemLogs, setSystemLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSystemLogs = async () => {
      try {
        const response = await fetch('/monitoring/logs?type=console&limit=20');
        if (response.ok) {
          const data = await response.json();
          setSystemLogs(data.logs || []);
        }
      } catch (err) {
        console.error('Failed to fetch system logs:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSystemLogs();
    const interval = setInterval(fetchSystemLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (uptime) => {
    if (!uptime) return '0s';
    
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
  };

  const getMemoryUsagePercentage = () => {
    if (!metrics?.memoryUsage) return 0;
    const denominator = metrics.memoryUsage.heapLimit || metrics.memoryUsage.heapTotal;
    return ((metrics.memoryUsage.heapUsed / denominator) * 100).toFixed(1);
  };

  const getLogLevelIcon = (level) => {
    const levelStr = String(level || 'info').toLowerCase();
    switch (levelStr) {
      case 'error': return <FiAlertTriangle size={14} style={{ color: '#ef4444' }} />;
      case 'warn':
      case 'warning': return <FiAlertTriangle size={14} style={{ color: '#f59e0b' }} />;
      case 'info': return <FiInfo size={14} style={{ color: '#3b82f6' }} />;
      case 'debug': return <FiActivity size={14} style={{ color: '#6b7280' }} />;
      default: return <FiInfo size={14} style={{ color: '#3b82f6' }} />;
    }
  };

  const getLogLevelColor = (level) => {
    const levelStr = String(level || 'info').toLowerCase();
    switch (levelStr) {
      case 'error': return '#ef4444';
      case 'warn':
      case 'warning': return '#f59e0b';
      case 'info': return '#3b82f6';
      case 'debug': return '#6b7280';
      default: return '#3b82f6';
    }
  };

  const memoryPercentage = getMemoryUsagePercentage();

  return (
    <div className="system-logs-container">
      {/* System Information Header */}
      <div className="system-info-header">
        <div className="system-info-main">
          <div className="system-info-item">
            <FiServer size={16} style={{ color: '#10b981' }} />
            <span className="system-info-label">Process ID:</span>
            <span className="system-info-value">{metrics?.system?.pid || 'N/A'}</span>
          </div>
          <div className="system-info-item">
            <FiCpu size={16} style={{ color: '#3b82f6' }} />
            <span className="system-info-label">Uptime:</span>
            <span className="system-info-value">{formatUptime(metrics?.uptime)}</span>
          </div>
          <div className="system-info-item">
            <FiHardDrive size={16} style={{ color: '#8b5cf6' }} />
            <span className="system-info-label">Memory:</span>
            <span className="system-info-value">{memoryPercentage}%</span>
          </div>
          <div className="system-info-item">
            <FiWifi size={16} style={{ color: '#f59e0b' }} />
            <span className="system-info-label">Platform:</span>
            <span className="system-info-value">{metrics?.system?.platform || 'unknown'}</span>
          </div>
        </div>
        
        <div className="system-info-secondary">
          <div className="system-info-item">
            <FiActivity size={16} style={{ color: '#6b7280' }} />
            <span className="system-info-label">Node:</span>
            <span className="system-info-value">{metrics?.system?.version || 'unknown'}</span>
          </div>
          <div className="system-info-item">
            <FiClock size={16} style={{ color: '#6b7280' }} />
            <span className="system-info-label">Environment:</span>
            <span className="system-info-value">{metrics?.system?.nodeEnv || 'development'}</span>
          </div>
        </div>
      </div>

      {/* Memory Usage Details */}
      <div className="memory-details">
        <div className="memory-section">
          <h4>Memory Usage Details</h4>
          <div className="memory-grid">
            <div className="memory-item">
              <span className="memory-label">Heap Used:</span>
              <span className="memory-value">{formatBytes(metrics?.memoryUsage?.heapUsed || 0)}</span>
            </div>
            <div className="memory-item">
              <span className="memory-label">Heap Total:</span>
              <span className="memory-value">{formatBytes(metrics?.memoryUsage?.heapTotal || 0)}</span>
            </div>
            <div className="memory-item">
              <span className="memory-label">Heap Limit:</span>
              <span className="memory-value">{formatBytes(metrics?.memoryUsage?.heapLimit || 0)}</span>
            </div>
            <div className="memory-item">
              <span className="memory-label">RSS:</span>
              <span className="memory-value">{formatBytes(metrics?.memoryUsage?.rss || 0)}</span>
            </div>
            <div className="memory-item">
              <span className="memory-label">External:</span>
              <span className="memory-value">{formatBytes(metrics?.memoryUsage?.external || 0)}</span>
            </div>
            <div className="memory-item">
              <span className="memory-label">Utilization:</span>
              <span className="memory-value">{memoryPercentage}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* System Logs */}
      <div className="system-logs-section">
        <div className="logs-header">
          <h4>Recent System Logs</h4>
          <div className="logs-count">
            {systemLogs.length} logs
          </div>
        </div>
        
        {loading ? (
          <div className="loading-message">Loading system logs...</div>
                 ) : systemLogs.length > 0 ? (
           <div className="logs-container">
             {systemLogs.slice(0, 10).map((log, index) => {
               try {
                 return (
                   <div key={log.id || index} className="log-entry">
                     <div className="log-header">
                       <div className="log-level">
                         {getLogLevelIcon(log.level)}
                         <span className="log-level-text" style={{ color: getLogLevelColor(log.level) }}>
                           {String(log.level || 'info').toUpperCase()}
                         </span>
                       </div>
                       <div className="log-timestamp">
                         {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Unknown time'}
                       </div>
                     </div>
                     <div className="log-message">
                       {log.message || 'No message available'}
                     </div>
                     {log.source && (
                       <div className="log-source">
                         Source: {log.source}
                       </div>
                     )}
                   </div>
                 );
               } catch (error) {
                 console.error('Error rendering log entry:', error, log);
                 return (
                   <div key={log.id || index} className="log-entry">
                     <div className="log-message">
                       Error rendering log entry
                     </div>
                   </div>
                 );
               }
             })}
           </div>
        ) : (
          <div className="no-logs">
            No system logs available
          </div>
        )}
      </div>

      {/* Monitoring Information */}
      <div className="monitoring-info">
        <h4>Monitoring Configuration</h4>
        <div className="monitoring-grid">
          <div className="monitoring-item">
            <span className="monitoring-label">Level:</span>
            <span className="monitoring-value">{metrics?.monitoring?.level || 'level3'}</span>
          </div>
          <div className="monitoring-item">
            <span className="monitoring-label">Instance ID:</span>
            <span className="monitoring-value">{metrics?.monitoring?.instanceId || 'unknown'}</span>
          </div>
          <div className="monitoring-item">
            <span className="monitoring-label">Logs Count:</span>
            <span className="monitoring-value">{metrics?.monitoring?.logsCount || 0}</span>
          </div>
          <div className="monitoring-item">
            <span className="monitoring-label">Archived:</span>
            <span className="monitoring-value">{metrics?.monitoring?.archivedCount || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemLogs; 