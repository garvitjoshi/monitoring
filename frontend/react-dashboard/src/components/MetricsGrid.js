import React, { useMemo } from 'react';
import { 
  FiActivity, 
  FiServer, 
  FiClock, 
  FiAlertTriangle,
  FiCheck,
  FiX,
  FiTrendingUp,
  FiZap,
  FiHardDrive
} from 'react-icons/fi';
import AdvancedMetrics from './AdvancedMetrics';

const MetricsGrid = ({ metrics, formatUptime, selectedInstance, currentInstance, isLevel3Monitoring }) => {
  // Calculate memory usage percentage - moved outside conditional
  const memoryUsagePercent = useMemo(() => {
    if (!metrics?.memoryUsage?.heapLimit) return 0;
    return Math.round((metrics.memoryUsage.heapUsed / metrics.memoryUsage.heapLimit) * 100);
  }, [metrics?.memoryUsage]);

  // Get memory status color - moved outside conditional
  const memoryStatus = useMemo(() => {
    if (memoryUsagePercent < 60) return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)' };
    if (memoryUsagePercent < 80) return { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' };
    return { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)' };
  }, [memoryUsagePercent]);

  // Format memory with better precision
  const formatMemory = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (!metrics) return null;

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getHealthStatus = () => {
    const errorRate = parseFloat(metrics.errorRate || 0);
    if (errorRate === 0) return { status: 'ok', text: 'OK', icon: FiCheck, gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' };
    if (errorRate <= 5) return { status: 'warning', text: 'Warning', icon: FiAlertTriangle, gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' };
    return { status: 'error', text: 'Error', icon: FiX, gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' };
  };

  const health = getHealthStatus();
  const HealthIcon = health.icon;

  return (
    <div className="metrics-grid">
      {/* Instance Indicator */}
      {isLevel3Monitoring && (
        <div style={{ 
          gridColumn: '1 / -1',
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          gap: '8px', 
          marginBottom: '16px',
          padding: '12px 16px',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderRadius: '12px',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <FiServer size={18} style={{ color: '#10b981' }} />
          <span style={{ fontSize: '16px', fontWeight: '600', color: '#10b981' }}>
            {selectedInstance === 'all' ? '📊 All Instances Overview' : `📊 Instance: ${currentInstance?.name || selectedInstance}`}
          </span>
          {selectedInstance !== 'all' && currentInstance && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '4px',
              padding: '4px 8px',
              backgroundColor: '#10b981',
              borderRadius: '6px',
              fontSize: '11px',
              color: 'white',
              fontWeight: '600'
            }}>
              <div style={{ 
                width: '8px', 
                height: '8px', 
                borderRadius: '50%', 
                backgroundColor: 'white',
                animation: 'pulse 2s infinite'
              }}></div>
              LIVE
            </div>
          )}
        </div>
      )}

      {/* Health Status Card */}
      <div className="metric-card health-card">
        <div className="metric-card-gradient" style={{ background: health.gradient }} />
        <h3>
          <HealthIcon size={20} />
          Health Status
        </h3>
        <div className="metric-value health-value">
          <span className={`metric-status ${health.status}`} style={{ background: health.gradient, color: 'white' }}>
            {health.text}
          </span>
        </div>
        <div className="metric-label">
          {metrics.errorRate}% Error Rate
        </div>
        <div className="metric-trend">
          <FiTrendingUp size={16} />
          <span>System healthy and operational</span>
        </div>
      </div>

      {/* Performance Metrics Card */}
      <div className="metric-card performance-card">
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }} />
        <h3>
          <FiZap size={20} />
          Performance Metrics
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="metric-item">
            <div className="metric-value" style={{ fontSize: '1.5rem' }}>
              {formatNumber(metrics.totalRequests)}
            </div>
            <div className="metric-label">Total Requests</div>
          </div>
          <div className="metric-item">
            <div className="metric-value" style={{ fontSize: '1.5rem' }}>
              {metrics.averageResponseTime.toFixed(0)}ms
            </div>
            <div className="metric-label">Avg Response Time</div>
          </div>
        </div>
        <div className="metric-trend">
          <FiActivity size={16} />
          <span>Real-time performance monitoring</span>
        </div>
      </div>

      {/* System Status Card */}
      <div className="metric-card system-card">
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }} />
        <h3>
          <FiServer size={20} />
          System Status
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="metric-item">
            <div className="metric-value" style={{ fontSize: '1.2rem', color: '#10b981' }}>
              Running
            </div>
            <div className="metric-label">Application</div>
          </div>
          <div className="metric-item">
            <div className="metric-value" style={{ fontSize: '1.2rem' }}>
              {formatUptime(metrics.uptime)}
            </div>
            <div className="metric-label">Uptime</div>
          </div>
        </div>
        <div className="metric-trend">
          <FiCheck size={16} />
          <span>All systems operational</span>
        </div>
      </div>

      {/* Memory Usage Card */}
      <div className="metric-card memory-card">
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }} />
        <h3>
          <FiHardDrive size={20} />
          Memory Usage
        </h3>
        <div className="metric-value">
          {formatBytes(metrics.memoryUsage?.heapUsed || 0)}
        </div>
        <div className="metric-label">
          of {formatMemory(metrics.memoryUsage?.heapLimit || metrics.memoryUsage?.heapTotal || 0)} allocated
        </div>
        
        {/* Memory Progress Bar */}
        <div className="memory-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ 
                width: `${memoryUsagePercent}%`,
                backgroundColor: memoryStatus.color
              }}
            />
          </div>
          <span className="progress-text">{memoryUsagePercent}% used</span>
        </div>
        
        <div style={{ marginTop: '12px', fontSize: '0.875rem', color: '#6b7280' }}>
          RSS: {formatBytes(metrics.memoryUsage?.rss || 0)}
        </div>
      </div>

      {/* HTTP Methods Card */}
      <div className="metric-card methods-card">
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }} />
        <h3>
          <FiActivity size={20} />
          HTTP Methods
        </h3>
        <div style={{ display: 'grid', gap: '8px' }}>
          {Object.entries(metrics.requests || {}).map(([method, count]) => (
            <div key={method} className="method-item">
              <span className="method-name">{method}</span>
              <span className="method-count">{count}</span>
            </div>
          ))}
        </div>
        <div className="metric-trend">
          <FiActivity size={16} />
          <span>Request distribution</span>
        </div>
      </div>

      {/* Top Routes Card */}
      <div className="metric-card routes-card">
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }} />
        <h3>
          <FiClock size={20} />
          Top Routes
        </h3>
        <div style={{ display: 'grid', gap: '8px' }}>
          {metrics.topRoutes?.slice(0, 4).map((route, index) => (
            <div key={index} className="route-item">
              <span className="route-path">
                {route.route}
              </span>
              <span className="route-count">{route.count}</span>
            </div>
          )) || (
            <div className="no-data">
              No route data available
            </div>
          )}
        </div>
        <div className="metric-trend">
          <FiTrendingUp size={16} />
          <span>Most accessed endpoints</span>
        </div>
      </div>

      {/* Advanced Metrics Card - Takes 2 grid spaces */}
      <div className="metric-card advanced-metrics-card" style={{ gridColumn: 'span 2' }}>
        <div className="metric-card-gradient" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }} />
        <AdvancedMetrics metrics={metrics} />
      </div>
    </div>
  );
};

export default MetricsGrid; 