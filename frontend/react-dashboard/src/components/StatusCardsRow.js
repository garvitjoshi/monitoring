import React from 'react';
import { FiServer, FiDatabase, FiCpu, FiHardDrive, FiWifi, FiActivity, FiClock } from 'react-icons/fi';

const StatusCardsRow = ({ metrics, selectedInstance, currentInstance, isLevel3Monitoring }) => {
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

  const memoryPercentage = getMemoryUsagePercentage();

  return (
    <div className="status-cards-row">
      {/* System Status Card */}
      <div className="status-card">
        <div className="status-card-header">
          <div className="status-card-title">
            <FiServer size={20} />
            <span>System Status</span>
          </div>
          <div className="process-id">
            <FiActivity size={16} />
            <span>PID: {metrics?.system?.pid || 'N/A'}</span>
          </div>
        </div>
        
        <div className="status-card-content">
          {/* Application Health */}
          <div className="status-section">
            <div className="status-section-header">
              <FiWifi size={16} style={{ color: '#10b981' }} />
              <span>Application Health</span>
            </div>
            <div className="status-details">
              <div className="status-item">
                <span className="status-label">Status</span>
                <span className="status-value healthy">✅ Healthy</span>
              </div>
              <div className="status-item">
                <span className="status-label">Uptime</span>
                <span className="status-value">{formatUptime(metrics?.uptime)}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Environment</span>
                <span className="status-value">{metrics?.system?.nodeEnv || 'development'}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Platform</span>
                <span className="status-value">{metrics?.system?.platform || 'unknown'}</span>
              </div>
            </div>
          </div>

          {/* Memory Usage */}
          <div className="status-section">
            <div className="status-section-header">
              <FiCpu size={16} style={{ color: '#3b82f6' }} />
              <span>Memory Usage</span>
            </div>
            <div className="status-details">
              <div className="status-item">
                <span className="status-label">Heap Used</span>
                <span className="status-value">{formatBytes(metrics?.memoryUsage?.heapUsed || 0)}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Heap Total</span>
                <span className="status-value">{formatBytes(metrics?.memoryUsage?.heapTotal || 0)}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Usage %</span>
                <span className="status-value">{memoryPercentage}%</span>
              </div>
              <div className="status-item">
                <span className="status-label">RSS</span>
                <span className="status-value">{formatBytes(metrics?.memoryUsage?.rss || 0)}</span>
              </div>
            </div>
          </div>

          {/* System Info */}
          <div className="status-section">
            <div className="status-section-header">
              <FiHardDrive size={16} style={{ color: '#8b5cf6' }} />
              <span>System Info</span>
            </div>
            <div className="status-details">
              <div className="status-item">
                <span className="status-label">Node Version</span>
                <span className="status-value">{metrics?.system?.version || 'unknown'}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Monitoring Level</span>
                <span className="status-value">{metrics?.monitoring?.level || 'level3'}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Instance ID</span>
                <span className="status-value">{metrics?.monitoring?.instanceId || 'unknown'}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Logs Count</span>
                <span className="status-value">{metrics?.monitoring?.logsCount || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Database Connections Card */}
      <div className="status-card">
        <div className="status-card-header">
          <div className="status-card-title">
            <FiDatabase size={20} />
            <span>Database Connections</span>
          </div>
          <div className="connection-status">
            <FiActivity size={16} />
            <span>Real-time</span>
          </div>
        </div>
        
        <div className="status-card-content">
          <DatabaseConnectionsContent />
        </div>
      </div>
    </div>
  );
};

// Separate component for database connections content to avoid circular imports
const DatabaseConnectionsContent = () => {
  const [connectionData, setConnectionData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchConnectionData = async () => {
      try {
        const response = await fetch('/monitoring/database-connections');
        if (response.ok) {
          const data = await response.json();
          setConnectionData(data);
        }
      } catch (err) {
        console.error('Failed to fetch database connections:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchConnectionData();
    const interval = setInterval(fetchConnectionData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="loading-message">Loading database connections...</div>;
  }

  if (!connectionData) {
    return <div className="no-data">No database connection data available</div>;
  }

  const getConnectionStatusColor = (state) => {
    switch (state) {
      case 'connected': return '#10b981';
      case 'connecting': return '#f59e0b';
      case 'disconnected': return '#ef4444';
      case 'disconnecting': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getConnectionStatusIcon = (state) => {
    switch (state) {
      case 'connected': return <FiWifi size={16} style={{ color: '#10b981' }} />;
      case 'connecting':
      case 'disconnecting': return <FiActivity size={16} style={{ color: '#f59e0b' }} />;
      case 'disconnected': return <FiWifi size={16} style={{ color: '#ef4444' }} />;
      default: return <FiDatabase size={16} style={{ color: '#6b7280' }} />;
    }
  };

  return (
    <>
      {/* Connection Status */}
      <div className="status-section">
        <div className="status-section-header">
          <FiDatabase size={16} style={{ color: getConnectionStatusColor(connectionData.connection?.state) }} />
          <span>Connection Status</span>
        </div>
        <div className="status-details">
          <div className="status-item">
            <span className="status-label">State</span>
            <span className="status-value" style={{ color: getConnectionStatusColor(connectionData.connection?.state) }}>
              {getConnectionStatusIcon(connectionData.connection?.state)}
              {connectionData.connection?.state || 'unknown'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Host</span>
            <span className="status-value">{connectionData.connection?.host || 'unknown'}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Port</span>
            <span className="status-value">{connectionData.connection?.port || 'unknown'}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Database</span>
            <span className="status-value">{connectionData.connection?.name || 'unknown'}</span>
          </div>
        </div>
      </div>

      {/* Pool Information */}
      {connectionData.pool && (
        <div className="status-section">
          <div className="status-section-header">
            <FiActivity size={16} style={{ color: '#3b82f6' }} />
            <span>Connection Pool</span>
          </div>
          <div className="status-details">
            <div className="status-item">
              <span className="status-label">Active</span>
              <span className="status-value">{connectionData.pool.active || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Idle</span>
              <span className="status-value">{connectionData.pool.idle || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Total</span>
              <span className="status-value">{connectionData.pool.total || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Pending</span>
              <span className="status-value">{connectionData.connections?.pending || 0}</span>
            </div>
          </div>
        </div>
      )}

      {/* Monitoring Info */}
      {connectionData.monitoring && (
        <div className="status-section">
          <div className="status-section-header">
            <FiClock size={16} style={{ color: '#8b5cf6' }} />
            <span>Monitoring</span>
          </div>
          <div className="status-details">
            <div className="status-item">
              <span className="status-label">Collection</span>
              <span className="status-value">{connectionData.monitoring.collection}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Database</span>
              <span className="status-value">{connectionData.monitoring.database}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Last Updated</span>
              <span className="status-value">
                {new Date(connectionData.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default StatusCardsRow; 