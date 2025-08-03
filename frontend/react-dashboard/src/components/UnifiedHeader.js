import React from 'react';
import { FiRefreshCw, FiActivity, FiWifi, FiWifiOff, FiClock } from 'react-icons/fi';

const UnifiedHeader = ({
  currentTime,
  connected,
  loading,
  autoRefresh,
  lastUpdated,
  performanceMetrics,
  error,
  onRefresh,
  onAutoRefreshChange,
  onGradientChange,
  onToggleView,
  showEnhancedDashboard,
  // Instance filter props
  availableInstances,
  selectedInstance,
  onInstanceChange,
  isLevel3Monitoring,
  currentInstance,
  formatTime
}) => {
  return (
    <header className="unified-header">
      <div className="header-container">
        {/* Main Header Row */}
        <div className="header-main">
          <div className="header-brand">
            <h1 className="header-title">
              🔍 Sherlock API Monitoring Dashboard
            </h1>
            <p className="header-subtitle">Real-time monitoring and observability for your application</p>
          </div>
          
          <div className="header-actions">
            {/* Time Display */}
            <div className="time-display">
              <FiClock size={16} />
              <span className="current-time">{formatTime(currentTime)}</span>
            </div>
            
            {/* Connection Status */}
            <div className={`status-indicator ${connected ? 'status-connected' : 'status-disconnected'}`}>
              <div className="status-dot" />
              {connected ? (
                <>
                  <FiWifi size={14} />
                  Connected
                </>
              ) : (
                <>
                  <FiWifiOff size={14} />
                  Disconnected
                </>
              )}
            </div>

            {/* Instance Filter for Level 3 Monitoring */}
            {isLevel3Monitoring && (
              <div className="instance-filter-unified">
                <select 
                  value={selectedInstance} 
                  onChange={(e) => onInstanceChange(e.target.value)}
                  className="instance-select-unified"
                >
                  <option value="all">
                    🌐 All ({availableInstances.length})
                  </option>
                  {availableInstances.map((instance) => (
                    <option key={instance.id} value={instance.id}>
                      {currentInstance && currentInstance.id === instance.id ? '🟢 ' : ''}{instance.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Gradient Change Button */}
            <button 
              className="gradient-change-btn-unified" 
              onClick={onGradientChange}
              title="Change background gradient"
            >
              <span>🌈</span>
            </button>
          </div>
        </div>

        {/* Control Bar */}
        <div className="header-controls">
          <div className="controls-left">
            <button
              className="toggle-view-btn-unified"
              onClick={onToggleView}
            >
              {showEnhancedDashboard ? '📊 Classic View' : '🚀 Enhanced View'}
            </button>
          </div>
          
          <div className="controls-right">
            {/* Performance Metrics Display - First on right */}
            {performanceMetrics && (
              <div className="performance-metrics-unified">
                {performanceMetrics.memoryUsage && (
                  <span className="memory-indicator-unified">
                    {performanceMetrics.memoryUsage.percentage.toFixed(1)}% RAM
                  </span>
                )}
              </div>
            )}

            {lastUpdated && (
              <span className="last-updated-unified">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}

            {/* Auto-refresh */}
            <label className="auto-refresh-unified">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => onAutoRefreshChange(e.target.checked)}
              />
              Auto-refresh: 5s
            </label>

            {/* Refresh button moved to right */}
            <button 
              className="refresh-btn-unified" 
              onClick={onRefresh}
              disabled={loading}
            >
              <FiRefreshCw size={16} className={loading ? 'spinning' : ''} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
        
        {/* Error Message */}
        {error && (
          <div className="error-message-unified">
            ⚠️ {error}
          </div>
        )}
      </div>
    </header>
  );
};

export default UnifiedHeader; 