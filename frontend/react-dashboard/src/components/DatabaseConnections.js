import React, { useState, useEffect } from 'react';
import { FiDatabase, FiWifi, FiWifiOff, FiActivity, FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

const DatabaseConnections = () => {
  const [connectionData, setConnectionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchConnectionData = async () => {
    try {
      setError(null);
      const response = await fetch('/monitoring/database-connections');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      setConnectionData(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch database connections:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnectionData();
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchConnectionData, 10000);
    return () => clearInterval(interval);
  }, []);

  const getConnectionStatusColor = (state) => {
    switch (state) {
      case 'connected':
        return '#10b981';
      case 'connecting':
        return '#f59e0b';
      case 'disconnected':
        return '#ef4444';
      case 'disconnecting':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  const getConnectionStatusIcon = (state) => {
    switch (state) {
      case 'connected':
        return <FiWifi size={16} style={{ color: '#10b981' }} />;
      case 'connecting':
      case 'disconnecting':
        return <FiActivity size={16} style={{ color: '#f59e0b' }} />;
      case 'disconnected':
        return <FiWifiOff size={16} style={{ color: '#ef4444' }} />;
      default:
        return <FiDatabase size={16} style={{ color: '#6b7280' }} />;
    }
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined) return '0';
    return num.toLocaleString();
  };

  const getPoolHealthColor = (current, total) => {
    if (!total || total === 0) return '#6b7280';
    const percentage = (current / total) * 100;
    if (percentage > 80) return '#ef4444';
    if (percentage > 60) return '#f59e0b';
    return '#10b981';
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>
            <FiDatabase size={20} />
            Database Connections
          </h3>
        </div>
        <div className="card-content">
          <div className="loading-message">Loading database connection information...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>
            <FiDatabase size={20} />
            Database Connections
          </h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <FiWifiOff size={16} style={{ color: '#ef4444' }} />
            <span>Failed to load database connections: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!connectionData || connectionData.status === 'no_connection') {
    return (
      <div className="card">
        <div className="card-header">
          <h3>
            <FiDatabase size={20} />
            Database Connections
          </h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <FiWifiOff size={16} style={{ color: '#ef4444' }} />
            <span>No database connection available</span>
          </div>
        </div>
      </div>
    );
  }

  const { connection, pool, monitoring, mongoose } = connectionData;

  return (
    <div className="card">
      <div className="card-header">
        <h3>
          <FiDatabase size={20} />
          Database Connections
        </h3>
        {lastUpdated && (
          <span className="last-updated">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>
      
      <div className="card-content">
        <div style={{ display: 'grid', gap: '20px' }}>
          
          {/* Connection Status */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              {getConnectionStatusIcon(connection.state)}
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Connection Status</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Status</span>
                <span style={{ 
                  color: getConnectionStatusColor(connection.state), 
                  fontWeight: '500',
                  textTransform: 'capitalize'
                }}>
                  {connection.state}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Host</span>
                <span style={{ fontWeight: '500' }}>{connection.host}:{connection.port}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Database</span>
                <span style={{ fontWeight: '500' }}>{connection.name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Ready State</span>
                <span style={{ fontWeight: '500' }}>{connection.readyState}</span>
              </div>
            </div>
          </div>

          {/* Connection Pool */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiActivity size={16} style={{ color: '#3b82f6' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Connection Pool</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Current</span>
                <span style={{ 
                  fontWeight: '500',
                  color: getPoolHealthColor(pool.connections.current, pool.connections.total)
                }}>
                  {formatNumber(pool.connections.current)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Available</span>
                <span style={{ fontWeight: '500', color: '#10b981' }}>
                  {formatNumber(pool.connections.available)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Pending</span>
                <span style={{ fontWeight: '500', color: pool.connections.pending > 0 ? '#f59e0b' : '#6b7280' }}>
                  {formatNumber(pool.connections.pending)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total</span>
                <span style={{ fontWeight: '500' }}>
                  {formatNumber(pool.connections.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Pool Statistics */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiTrendingUp size={16} style={{ color: '#8b5cf6' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Pool Statistics</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Active</span>
                <span style={{ 
                  fontWeight: '500',
                  color: getPoolHealthColor(pool.pool.active, pool.pool.total)
                }}>
                  {formatNumber(pool.pool.active)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Idle</span>
                <span style={{ fontWeight: '500', color: '#10b981' }}>
                  {formatNumber(pool.pool.idle)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Pool</span>
                <span style={{ fontWeight: '500' }}>
                  {formatNumber(pool.pool.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Monitoring Configuration */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiDatabase size={16} style={{ color: '#059669' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Monitoring Config</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Collection</span>
                <span style={{ fontWeight: '500' }}>{monitoring.collection}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Database</span>
                <span style={{ fontWeight: '500' }}>{monitoring.database}</span>
              </div>
            </div>
          </div>

          {/* Mongoose Details (if available) */}
          {mongoose && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <FiDatabase size={16} style={{ color: '#dc2626' }} />
                <span style={{ fontWeight: '600', color: '#1f2937' }}>Mongoose Details</span>
              </div>
              <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Ready State</span>
                  <span style={{ fontWeight: '500' }}>{mongoose.readyState}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Models</span>
                  <span style={{ fontWeight: '500' }}>{mongoose.models?.length || 0}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Collections</span>
                  <span style={{ fontWeight: '500' }}>{mongoose.collections?.length || 0}</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default DatabaseConnections; 