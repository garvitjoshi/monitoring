import React, { useState } from 'react';
import { 
  FiBarChart, 
  FiTrendingUp, 
  FiClock, 
  FiUsers, 
  FiAlertTriangle,
  FiActivity,
  FiGlobe,
  FiCpu,
  FiDatabase,
  FiTarget,
  FiZap
} from 'react-icons/fi';
import { 
  ResponsiveContainer, 
  PieChart,
  Pie
} from 'recharts';

const AdvancedMetrics = ({ metrics }) => {
  const [activeTab, setActiveTab] = useState('performance');

  const COLORS = {
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',
    primary: '#4c51bf',
    secondary: '#6b7280'
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatPercentage = (value) => {
    return `${value.toFixed(2)}%`;
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const renderPerformanceMetrics = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
        <FiTrendingUp size={16} style={{ color: '#6b7280' }} />
        <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Comprehensive Performance Dashboard</span>
      </div>
      
      {/* Main Metrics Grid - 2x2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '16px', flex: '0 0 auto' }}>
        {/* Response Time */}
        <div style={{ 
          background: 'rgba(59, 130, 246, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(59, 130, 246, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiZap size={14} style={{ color: COLORS.primary }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Response Time</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.primary }}>
            {formatDuration(metrics?.performance?.responseTime?.average || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            Min: {formatDuration(metrics?.performance?.responseTime?.min || 0)} • Max: {formatDuration(metrics?.performance?.responseTime?.max || 0)}
          </div>
        </div>

        {/* Throughput */}
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiActivity size={14} style={{ color: COLORS.success }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Throughput</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.success }}>
            {formatNumber(metrics?.performance?.throughput?.requestsPerSecond || 0)}/s
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            {formatNumber(metrics?.performance?.throughput?.requestsPerMinute || 0)}/min
          </div>
        </div>

        {/* Error Rate */}
        <div style={{ 
          background: 'rgba(239, 68, 68, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(239, 68, 68, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiAlertTriangle size={14} style={{ color: COLORS.error }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Error Rate</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.error }}>
            {formatPercentage(metrics?.performance?.errorRate || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            {formatNumber(metrics?.businessMetrics?.totalErrors || 0)} errors
          </div>
        </div>

        {/* Success Rate */}
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiTarget size={14} style={{ color: COLORS.success }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Success Rate</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.success }}>
            {formatPercentage(metrics?.performance?.successRate || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            {formatNumber(metrics?.businessMetrics?.totalSuccess || 0)} successful
          </div>
        </div>
      </div>

      {/* Response Time Percentiles - Compact */}
      {metrics?.performance?.responseTime?.percentiles && (
        <div style={{ marginBottom: '16px', flex: '0 0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
            <FiTrendingUp size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Response Time Percentiles</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
            {Object.entries(metrics.performance.responseTime.percentiles).map(([percentile, value]) => (
              <div key={percentile} style={{ 
                textAlign: 'center',
                background: 'rgba(59, 130, 246, 0.05)',
                padding: '8px',
                borderRadius: '6px',
                border: '1px solid rgba(59, 130, 246, 0.1)'
              }}>
                <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>
                  {percentile.toUpperCase()}
                </div>
                <div style={{ fontSize: '0.875rem', fontWeight: '700', color: COLORS.primary }}>
                  {formatDuration(value || 0)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Health Summary - Bottom Section */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
          <FiCpu size={14} style={{ color: '#6b7280' }} />
          <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>System Health Summary</span>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {/* Memory Usage */}
          <div style={{ 
            background: 'rgba(245, 158, 11, 0.1)', 
            padding: '8px', 
            borderRadius: '6px',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Memory</div>
            <div style={{ fontSize: '0.875rem', fontWeight: '700', color: '#f59e0b' }}>
              {formatBytes(metrics?.systemHealth?.memoryUsage?.heapUsed || 0)}
            </div>
            <div style={{ fontSize: '0.6rem', color: '#6b7280' }}>
              of {formatBytes(metrics?.systemHealth?.memoryUsage?.heapTotal || 0)}
            </div>
          </div>

          {/* CPU Usage */}
          <div style={{ 
            background: 'rgba(16, 185, 129, 0.1)', 
            padding: '8px', 
            borderRadius: '6px',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>CPU</div>
            <div style={{ fontSize: '0.875rem', fontWeight: '700', color: COLORS.success }}>
              {formatDuration(metrics?.systemHealth?.cpuUsage?.user || 0)}
            </div>
            <div style={{ fontSize: '0.6rem', color: '#6b7280' }}>user time</div>
          </div>

          {/* Uptime */}
          <div style={{ 
            background: 'rgba(99, 102, 241, 0.1)', 
            padding: '8px', 
            borderRadius: '6px',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Uptime</div>
            <div style={{ fontSize: '0.875rem', fontWeight: '700', color: '#6366f1' }}>
              {Math.floor((metrics?.systemHealth?.uptime || 0) / 3600)}h {Math.floor(((metrics?.systemHealth?.uptime || 0) % 3600) / 60)}m
            </div>
            <div style={{ fontSize: '0.6rem', color: '#6b7280' }}>running</div>
          </div>
        </div>

        {/* Client Analytics Summary */}
        <div style={{ marginTop: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiGlobe size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Client Analytics</span>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            {/* Top User Agent */}
            <div style={{ 
              background: 'rgba(59, 130, 246, 0.05)', 
              padding: '8px', 
              borderRadius: '6px',
              border: '1px solid rgba(59, 130, 246, 0.1)'
            }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Top User Agent</div>
              <div style={{ fontSize: '0.7rem', color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {metrics?.clients?.topUserAgents?.[0]?.userAgent?.substring(0, 25) || 'N/A'}...
              </div>
              <div style={{ fontSize: '0.6rem', color: COLORS.primary, fontWeight: '600' }}>
                {formatNumber(metrics?.clients?.topUserAgents?.[0]?.count || 0)} requests
              </div>
            </div>

            {/* Top IP */}
            <div style={{ 
              background: 'rgba(16, 185, 129, 0.05)', 
              padding: '8px', 
              borderRadius: '6px',
              border: '1px solid rgba(16, 185, 129, 0.1)'
            }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Top IP Address</div>
              <div style={{ fontSize: '0.7rem', color: '#374151', fontFamily: 'monospace' }}>
                {metrics?.clients?.topIPs?.[0]?.ip || 'N/A'}
              </div>
              <div style={{ fontSize: '0.6rem', color: COLORS.primary, fontWeight: '600' }}>
                {formatNumber(metrics?.clients?.topIPs?.[0]?.count || 0)} requests
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderClientAnalytics = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
        <FiGlobe size={16} style={{ color: '#6b7280' }} />
        <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Comprehensive Client Analytics</span>
      </div>
      
      {/* Client Overview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '16px', flex: '0 0 auto' }}>
        {/* Total Unique Clients */}
        <div style={{ 
          background: 'rgba(59, 130, 246, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiUsers size={14} style={{ color: COLORS.primary }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Unique IPs</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: COLORS.primary }}>
            {formatNumber(metrics?.clients?.topIPs?.length || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            active clients
          </div>
        </div>

        {/* Total User Agents */}
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiGlobe size={14} style={{ color: COLORS.success }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>User Agents</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: COLORS.success }}>
            {formatNumber(metrics?.clients?.topUserAgents?.length || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            unique browsers
          </div>
        </div>
      </div>

      {/* Detailed Lists */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Top User Agents */}
        <div style={{ 
          background: 'rgba(59, 130, 246, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(59, 130, 246, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiGlobe size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Top User Agents</span>
          </div>
          {metrics?.clients?.topUserAgents?.length > 0 ? (
            <div style={{ maxHeight: '120px', overflowY: 'auto' }}>
              {metrics.clients.topUserAgents.slice(0, 4).map((item, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '4px 0',
                  borderBottom: index < 3 ? '1px solid #f3f4f6' : 'none'
                }}>
                  <div style={{ fontSize: '0.65rem', color: '#374151', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.userAgent.substring(0, 30)}...
                  </div>
                  <div style={{ fontSize: '0.65rem', fontWeight: '600', color: COLORS.primary }}>
                    {formatNumber(item.count)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '12px', color: '#6b7280', fontSize: '0.7rem' }}>
              No user agent data available
            </div>
          )}
        </div>

        {/* Top IP Addresses */}
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiUsers size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Top IP Addresses</span>
          </div>
          {metrics?.clients?.topIPs?.length > 0 ? (
            <div style={{ maxHeight: '120px', overflowY: 'auto' }}>
              {metrics.clients.topIPs.slice(0, 4).map((item, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '4px 0',
                  borderBottom: index < 3 ? '1px solid #f3f4f6' : 'none'
                }}>
                  <div style={{ fontSize: '0.65rem', color: '#374151', fontFamily: 'monospace' }}>
                    {item.ip}
                  </div>
                  <div style={{ fontSize: '0.65rem', fontWeight: '600', color: COLORS.primary }}>
                    {formatNumber(item.count)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '12px', color: '#6b7280', fontSize: '0.7rem' }}>
              No IP data available
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderErrorAnalytics = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
        <FiAlertTriangle size={16} style={{ color: '#6b7280' }} />
        <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Comprehensive Error Analytics</span>
      </div>
      
      {/* Error Overview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '16px', flex: '0 0 auto' }}>
        {/* Total Errors */}
        <div style={{ 
          background: 'rgba(239, 68, 68, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiAlertTriangle size={14} style={{ color: COLORS.error }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Total Errors</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: COLORS.error }}>
            {formatNumber(metrics?.businessMetrics?.totalErrors || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            of {formatNumber(metrics?.businessMetrics?.totalRequests || 0)} requests
          </div>
        </div>

        {/* Error Rate */}
        <div style={{ 
          background: 'rgba(245, 158, 11, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(245, 158, 11, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiAlertTriangle size={14} style={{ color: COLORS.warning }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Error Rate</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: COLORS.warning }}>
            {formatPercentage(metrics?.performance?.errorRate || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            failure rate
          </div>
        </div>
      </div>

      {/* Error Details */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Error Types Chart */}
        <div style={{ 
          background: 'rgba(239, 68, 68, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(239, 68, 68, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiAlertTriangle size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Error Types Distribution</span>
          </div>
          {metrics?.errors?.errorTypes && Object.keys(metrics.errors.errorTypes).length > 0 ? (
            <div style={{ height: '120px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={Object.entries(metrics.errors.errorTypes).map(([type, count]) => ({
                      name: type,
                      value: count,
                      fill: type === 'server' ? COLORS.error : COLORS.warning
                    }))}
                    cx="50%"
                    cy="50%"
                    outerRadius={40}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280', fontSize: '0.7rem' }}>
              No error types available
            </div>
          )}
        </div>

        {/* Top Error Routes */}
        <div style={{ 
          background: 'rgba(245, 158, 11, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(245, 158, 11, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiBarChart size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Top Error Routes</span>
          </div>
          {metrics?.errors?.topErrorRoutes?.length > 0 ? (
            <div style={{ maxHeight: '120px', overflowY: 'auto' }}>
              {metrics.errors.topErrorRoutes.slice(0, 4).map((item, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '4px 0',
                  borderBottom: index < 3 ? '1px solid #f3f4f6' : 'none'
                }}>
                  <div style={{ fontSize: '0.65rem', color: '#374151', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.route}
                  </div>
                  <div style={{ fontSize: '0.65rem', fontWeight: '600', color: COLORS.error }}>
                    {formatNumber(item.count)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '12px', color: '#6b7280', fontSize: '0.7rem' }}>
              No error route data available
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderSystemHealth = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
        <FiCpu size={16} style={{ color: '#6b7280' }} />
        <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Comprehensive System Health</span>
      </div>
      
      {/* System Overview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '16px', flex: '0 0 auto' }}>
        {/* Memory Usage */}
        <div style={{ 
          background: 'rgba(59, 130, 246, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiCpu size={14} style={{ color: COLORS.primary }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Memory</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.primary }}>
            {formatBytes(metrics?.systemHealth?.memoryUsage?.heapUsed || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            of {formatBytes(metrics?.systemHealth?.memoryUsage?.heapTotal || 0)}
          </div>
        </div>

        {/* CPU Usage */}
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.1)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <FiActivity size={14} style={{ color: COLORS.success }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>CPU</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: COLORS.success }}>
            {formatDuration(metrics?.systemHealth?.cpuUsage?.user || 0)}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280', marginTop: '2px' }}>
            user time
          </div>
        </div>
      </div>

      {/* Detailed System Info */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* System Info */}
        <div style={{ 
          background: 'rgba(99, 102, 241, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(99, 102, 241, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiClock size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>System Information</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Uptime</div>
              <div style={{ fontSize: '0.875rem', fontWeight: '700', color: '#6366f1' }}>
                {Math.floor((metrics?.systemHealth?.uptime || 0) / 3600)}h {Math.floor(((metrics?.systemHealth?.uptime || 0) % 3600) / 60)}m
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Platform</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#374151' }}>
                {metrics?.systemHealth?.platform || 'N/A'}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Node Version</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#374151' }}>
                {metrics?.systemHealth?.nodeVersion || 'N/A'}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Architecture</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#374151' }}>
                {metrics?.systemHealth?.arch || 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Memory Details */}
        <div style={{ 
          background: 'rgba(245, 158, 11, 0.05)', 
          padding: '12px', 
          borderRadius: '8px',
          border: '1px solid rgba(245, 158, 11, 0.1)',
          flex: '1'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <FiDatabase size={14} style={{ color: '#6b7280' }} />
            <span style={{ fontWeight: '600', fontSize: '0.75rem' }}>Memory Details</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>RSS</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#f59e0b' }}>
                {formatBytes(metrics?.systemHealth?.memoryUsage?.rss || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>External</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#f59e0b' }}>
                {formatBytes(metrics?.systemHealth?.memoryUsage?.external || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Array Buffers</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#f59e0b' }}>
                {formatBytes(metrics?.systemHealth?.memoryUsage?.arrayBuffers || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginBottom: '2px' }}>Storage</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#f59e0b' }}>
                {formatNumber(metrics?.storage?.memoryLogs || 0)} logs
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
        <FiBarChart size={20} />
        <span style={{ fontWeight: '600', fontSize: '1rem' }}>Advanced Metrics</span>
      </div>
      
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
        <button 
          className={`btn ${activeTab === 'performance' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('performance')}
          style={{ fontSize: '0.75rem', padding: '4px 8px' }}
        >
          Performance
        </button>
        <button 
          className={`btn ${activeTab === 'clients' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('clients')}
          style={{ fontSize: '0.75rem', padding: '4px 8px' }}
        >
          Clients
        </button>
        <button 
          className={`btn ${activeTab === 'errors' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('errors')}
          style={{ fontSize: '0.75rem', padding: '4px 8px' }}
        >
          Errors
        </button>
        <button 
          className={`btn ${activeTab === 'system' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('system')}
          style={{ fontSize: '0.75rem', padding: '4px 8px' }}
        >
          System
        </button>
      </div>
      
      <div style={{ flex: '1', overflow: 'auto' }}>
        {activeTab === 'performance' && renderPerformanceMetrics()}
        {activeTab === 'clients' && renderClientAnalytics()}
        {activeTab === 'errors' && renderErrorAnalytics()}
        {activeTab === 'system' && renderSystemHealth()}
      </div>
    </div>
  );
};

export default AdvancedMetrics; 