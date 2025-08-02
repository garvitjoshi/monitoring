import React from 'react';
import { FiServer, FiCpu, FiHardDrive, FiWifi } from 'react-icons/fi';

const SystemStatus = ({ metrics }) => {
  if (!metrics) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>
            <FiServer size={20} />
            System Status
          </h3>
        </div>
        <div className="card-content">
          <div className="loading-message">Loading system information...</div>
        </div>
      </div>
    );
  }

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
    if (!metrics.memoryUsage) return 0;
    // Use heapLimit for consistency with header display
    const denominator = metrics.memoryUsage.heapLimit || metrics.memoryUsage.heapTotal;
    return ((metrics.memoryUsage.heapUsed / denominator) * 100).toFixed(1);
  };

  const memoryPercentage = getMemoryUsagePercentage();

  return (
    <div className="card">
      <div className="card-header">
        <h3>
          <FiServer size={20} />
          System Status
        </h3>
      </div>
      
              <div className="card-content">
        <div style={{ display: 'grid', gap: '20px' }}>
          {/* Application Health */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiWifi size={16} style={{ color: '#10b981' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Application Health</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Status</span>
                <span style={{ color: '#10b981', fontWeight: '500' }}>✅ Healthy</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Uptime</span>
                <span style={{ fontWeight: '500' }}>{formatUptime(metrics.uptime)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Environment</span>
                <span style={{ fontWeight: '500' }}>
                  {process.env.NODE_ENV || 'development'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Sampling</span>
                <span style={{ fontWeight: '500', color: metrics.sampling?.enabled ? '#10b981' : '#6b7280' }}>
                  {metrics.sampling?.enabled ? `${metrics.sampling.percentage} ON` : 'OFF'}
                </span>
              </div>
            </div>
          </div>

          {/* Memory Usage */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiCpu size={16} style={{ color: '#3b82f6' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Memory Usage</span>
            </div>
            <div style={{ paddingLeft: '24px' }}>
              <div style={{ 
                background: '#f3f4f6', 
                borderRadius: '8px', 
                height: '8px', 
                marginBottom: '8px',
                overflow: 'hidden'
              }}>
                <div style={{
                  background: memoryPercentage > 80 ? '#ef4444' : memoryPercentage > 60 ? '#f59e0b' : '#10b981',
                  height: '100%',
                  width: `${Math.min(memoryPercentage, 100)}%`,
                  transition: 'width 0.3s ease'
                }} />
              </div>
              <div style={{ display: 'grid', gap: '4px', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Heap Used</span>
                  <span style={{ fontWeight: '500' }}>
                    {formatBytes(metrics.memoryUsage?.heapUsed || 0)} ({memoryPercentage}%)
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Heap Total</span>
                  <span style={{ fontWeight: '500' }}>
                    {formatBytes(metrics.memoryUsage?.heapTotal || 0)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Heap Limit</span>
                  <span style={{ fontWeight: '500' }}>
                    {formatBytes(metrics.memoryUsage?.heapLimit || 0)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>RSS</span>
                  <span style={{ fontWeight: '500' }}>
                    {formatBytes(metrics.memoryUsage?.rss || 0)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>External</span>
                  <span style={{ fontWeight: '500' }}>
                    {formatBytes(metrics.memoryUsage?.external || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Request Statistics */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FiHardDrive size={16} style={{ color: '#8b5cf6' }} />
              <span style={{ fontWeight: '600', color: '#1f2937' }}>Request Statistics</span>
            </div>
            <div style={{ display: 'grid', gap: '8px', paddingLeft: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Requests</span>
                <span style={{ fontWeight: '500' }}>{metrics.totalRequests?.toLocaleString() || 0}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Errors</span>
                <span style={{ fontWeight: '500', color: metrics.totalErrors > 0 ? '#ef4444' : '#10b981' }}>
                  {metrics.totalErrors || 0}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Error Rate</span>
                <span style={{ 
                  fontWeight: '500',
                  color: parseFloat(metrics.errorRate) > 5 ? '#ef4444' : parseFloat(metrics.errorRate) > 1 ? '#f59e0b' : '#10b981'
                }}>
                  {metrics.errorRate}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Avg Response Time</span>
                <span style={{ 
                  fontWeight: '500',
                  color: metrics.averageResponseTime > 1000 ? '#ef4444' : metrics.averageResponseTime > 500 ? '#f59e0b' : '#10b981'
                }}>
                  {metrics.averageResponseTime?.toFixed(0) || 0}ms
                </span>
              </div>
            </div>
          </div>

          {/* Status Code Distribution */}
          {metrics.statusCodes && Object.keys(metrics.statusCodes).length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ fontWeight: '600', color: '#1f2937' }}>Status Codes</span>
              </div>
              <div style={{ display: 'grid', gap: '4px', paddingLeft: '24px' }}>
                {Object.entries(metrics.statusCodes)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([code, count]) => {
                    const getStatusColor = (statusCode) => {
                      const status = parseInt(statusCode);
                      if (status >= 500) return '#ef4444';
                      if (status >= 400) return '#f59e0b';
                      if (status >= 300) return '#3b82f6';
                      return '#10b981';
                    };

                    return (
                      <div key={code} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ 
                          color: '#6b7280', 
                          fontSize: '0.875rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}>
                          <div style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: getStatusColor(code)
                          }} />
                          {code}xx
                        </span>
                        <span style={{ fontWeight: '500' }}>{count}</span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SystemStatus; 