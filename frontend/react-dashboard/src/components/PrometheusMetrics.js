import React, { useState, useEffect } from 'react';
import { FiBarChart, FiTrendingUp, FiClock } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { monitoringApi } from '../utils/api';

const PrometheusMetrics = ({ metrics }) => {
  const [routeAnalytics, setRouteAnalytics] = useState([]);
  const [errorAnalytics, setErrorAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState('routes');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [routes, errors] = await Promise.all([
          monitoringApi.getRouteAnalytics(10),
          monitoringApi.getErrorAnalytics()
        ]);
        setRouteAnalytics(routes);
        setErrorAnalytics(errors);
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      }
    };

    fetchAnalytics();
  }, []);

  const formatHttpMethodData = () => {
    if (!metrics?.requests) return [];
    
    return Object.entries(metrics.requests).map(([method, count]) => ({
      name: method,
      value: count,
      fill: getMethodColor(method)
    }));
  };

  const getMethodColor = (method) => {
    const colors = {
      GET: '#10b981',
      POST: '#3b82f6', 
      PUT: '#f59e0b',
      DELETE: '#ef4444',
      PATCH: '#8b5cf6',
      OPTIONS: '#6b7280',
      HEAD: '#14b8a6'
    };
    return colors[method] || '#6b7280';
  };

  const formatStatusCodeData = () => {
    if (!metrics?.statusCodes) return [];
    
    return Object.entries(metrics.statusCodes).map(([code, count]) => ({
      name: `${code}xx`,
      value: count,
      fill: getStatusColor(parseInt(code))
    }));
  };

  const getStatusColor = (statusCode) => {
    if (statusCode >= 500) return '#ef4444';
    if (statusCode >= 400) return '#f59e0b';
    if (statusCode >= 300) return '#3b82f6';
    return '#10b981';
  };

  const formatErrorTimeData = () => {
    if (!errorAnalytics?.errorsByTime) return [];
    
    return Object.entries(errorAnalytics.errorsByTime)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([time, count]) => ({
        time: new Date(time + ':00').toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        }),
        errors: count
      }));
  };

  return (
    <div className="card" style={{ maxHeight: '600px', overflow: 'hidden' }}>
      <div className="card-header">
        <h3>
          <FiBarChart size={20} />
          Prometheus Metrics
        </h3>
      </div>
      
      <div className="card-content" style={{ overflowY: 'auto', maxHeight: '450px' }}>
        {/* Tab Navigation */}
        <div style={{ 
          display: 'flex', 
          gap: '8px', 
          marginBottom: '16px',
          paddingBottom: '12px',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <button 
            className={`btn ${activeTab === 'routes' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('routes')}
            style={{ fontSize: '0.75rem', padding: '6px 12px' }}
          >
            Routes
          </button>
          <button 
            className={`btn ${activeTab === 'methods' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('methods')}
            style={{ fontSize: '0.75rem', padding: '6px 12px' }}
          >
            Methods
          </button>
          <button 
            className={`btn ${activeTab === 'errors' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('errors')}
            style={{ fontSize: '0.75rem', padding: '6px 12px' }}
          >
            Errors
          </button>
        </div>

        {activeTab === 'routes' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
              <FiTrendingUp size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Top Routes by Request Count</span>
            </div>
            
            {routeAnalytics.length > 0 ? (
              <div style={{ height: '200px', minHeight: '200px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={routeAnalytics}
                    margin={{ top: 5, right: 5, left: 5, bottom: 50 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis 
                      dataKey="route" 
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      fontSize={9}
                      stroke="#6b7280"
                    />
                    <YAxis fontSize={9} stroke="#6b7280" />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar dataKey="count" fill="#4c51bf" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280', fontSize: '0.875rem' }}>
                No route data available
              </div>
            )}
          </div>
        )}

        {activeTab === 'methods' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
              <FiBarChart size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>HTTP Methods Distribution</span>
            </div>
            
            {metrics?.requests ? (
              <div style={{ height: '180px', minHeight: '180px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={formatHttpMethodData()}
                    margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="name" fontSize={9} stroke="#6b7280" />
                    <YAxis fontSize={9} stroke="#6b7280" />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar dataKey="value" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280', fontSize: '0.875rem' }}>
                No method data available
              </div>
            )}

            {/* Status Codes */}
            <div style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Status Codes Distribution</span>
              </div>
              
              {metrics?.statusCodes ? (
                <div style={{ height: '160px', minHeight: '160px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={formatStatusCodeData()}
                      margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="name" fontSize={9} stroke="#6b7280" />
                      <YAxis fontSize={9} stroke="#6b7280" />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Bar dataKey="value" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280', fontSize: '0.875rem' }}>
                  No status code data available
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'errors' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
              <FiClock size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Error Timeline (Last 24h)</span>
            </div>
            
            {errorAnalytics?.errorsByTime && Object.keys(errorAnalytics.errorsByTime).length > 0 ? (
              <div style={{ height: '180px', minHeight: '180px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={formatErrorTimeData()}
                    margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="time" fontSize={9} stroke="#6b7280" />
                    <YAxis fontSize={9} stroke="#6b7280" />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="errors" 
                      stroke="#ef4444" 
                      strokeWidth={2}
                      dot={{ fill: '#ef4444', strokeWidth: 2, r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280', fontSize: '0.875rem' }}>
                No error timeline data available
              </div>
            )}

            {/* Top Error Routes */}
            {errorAnalytics?.errorsByRoute && errorAnalytics.errorsByRoute.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                  <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Top Error Routes</span>
                </div>
                
                <div style={{ display: 'grid', gap: '8px' }}>
                  {errorAnalytics.errorsByRoute.slice(0, 5).map((item, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '8px 12px',
                      background: '#fef2f2',
                      borderRadius: '6px',
                      border: '1px solid #fecaca'
                    }}>
                      <span style={{ 
                        fontSize: '0.875rem', 
                        color: '#7f1d1d',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: '200px'
                      }}>
                        {item.route}
                      </span>
                      <span style={{ 
                        fontWeight: '600',
                        color: '#dc2626',
                        background: 'white',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.75rem'
                      }}>
                        {item.count} errors
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Error Summary */}
            <div style={{ 
              marginTop: '16px', 
              padding: '12px',
              background: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: '#6b7280' }}>Total Errors:</span>
                  <div style={{ fontWeight: '600', color: '#ef4444', fontSize: '1.25rem' }}>
                    {errorAnalytics?.totalErrors || 0}
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6b7280' }}>Error Rate:</span>
                  <div style={{ fontWeight: '600', color: '#ef4444', fontSize: '1.25rem' }}>
                    {metrics?.errorRate || 0}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrometheusMetrics; 