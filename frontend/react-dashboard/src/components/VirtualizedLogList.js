import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FiClock, FiAlertTriangle, FiInfo, FiCheckCircle, FiXCircle } from 'react-icons/fi';

/**
 * Virtualized Log List Component
 * 
 * Handles large datasets efficiently by only rendering visible items
 * Features:
 * - Virtual scrolling for millions of logs
 * - Smooth scrolling performance
 * - Memory optimization
 * - Configurable buffer size
 */
const VirtualizedLogList = React.memo(({ 
  logs = [], 
  height = 600, 
  itemHeight = 80,
  bufferSize = 10,
  onLogClick,
  selectedLogId = null,
  className = ''
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(height);
  const containerRef = useRef(null);
  const scrollRef = useRef(null);

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize);
    const end = Math.min(logs.length, Math.ceil((scrollTop + containerHeight) / itemHeight) + bufferSize);
    return { start, end };
  }, [scrollTop, containerHeight, itemHeight, bufferSize, logs.length]);

  // Get visible logs
  const visibleLogs = useMemo(() => {
    return logs.slice(visibleRange.start, visibleRange.end);
  }, [logs, visibleRange]);

  // Calculate total height
  const totalHeight = useMemo(() => {
    return logs.length * itemHeight;
  }, [logs.length, itemHeight]);

  // Calculate offset for visible items
  const offsetY = useMemo(() => {
    return visibleRange.start * itemHeight;
  }, [visibleRange.start, itemHeight]);

  // Handle scroll
  const handleScroll = useCallback((event) => {
    setScrollTop(event.target.scrollTop);
  }, []);

  // Handle container resize
  useEffect(() => {
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Get log level icon
  const getLevelIcon = useCallback((level) => {
    switch (level.toLowerCase()) {
      case 'error':
        return <FiXCircle className="text-red-500" />;
      case 'warn':
      case 'warning':
        return <FiAlertTriangle className="text-yellow-500" />;
      case 'info':
        return <FiInfo className="text-blue-500" />;
      case 'debug':
        return <FiClock className="text-gray-500" />;
      default:
        return <FiCheckCircle className="text-green-500" />;
    }
  }, []);

  // Get log level color
  const getLevelColor = useCallback((level) => {
    switch (level.toLowerCase()) {
      case 'error':
        return 'border-red-200 bg-red-50';
      case 'warn':
      case 'warning':
        return 'border-yellow-200 bg-yellow-50';
      case 'info':
        return 'border-blue-200 bg-blue-50';
      case 'debug':
        return 'border-gray-200 bg-gray-50';
      default:
        return 'border-green-200 bg-green-50';
    }
  }, []);

  // Format timestamp
  const formatTimestamp = useCallback((timestamp) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString();
    } catch {
      return timestamp;
    }
  }, []);

  // Handle log click
  const handleLogClick = useCallback((log) => {
    if (onLogClick) {
      onLogClick(log);
    }
  }, [onLogClick]);

  // Render log item
  const renderLogItem = useCallback((log, index) => {
    const isSelected = selectedLogId === log.id;
    const levelColor = getLevelColor(log.level);
    const levelIcon = getLevelIcon(log.level);

    return (
      <div
        key={`${log.id}-${index}`}
        className={`log-item p-4 border-l-4 ${levelColor} hover:shadow-md transition-all duration-200 cursor-pointer ${
          isSelected ? 'ring-2 ring-blue-500' : ''
        }`}
        style={{ height: itemHeight }}
        onClick={() => handleLogClick(log)}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="flex-shrink-0">
              {levelIcon}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-sm font-medium text-gray-900 truncate">
                  {log.method || 'GET'} {log.path || log.url || 'Unknown'}
                </span>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  log.statusCode >= 400 ? 'bg-red-100 text-red-800' :
                  log.statusCode >= 300 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {log.statusCode || 'N/A'}
                </span>
              </div>
              
              <div className="text-sm text-gray-600 truncate">
                {log.message || log.body || 'No message'}
              </div>
              
              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                <span>{formatTimestamp(log.timestamp)}</span>
                {log.ip && <span>IP: {log.ip}</span>}
                {log.userAgent && (
                  <span className="truncate max-w-xs">
                    UA: {log.userAgent.substring(0, 50)}...
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex-shrink-0 ml-4">
            <div className="text-xs text-gray-500">
              {log.responseTime ? `${log.responseTime}ms` : ''}
            </div>
          </div>
        </div>
      </div>
    );
  }, [getLevelColor, getLevelIcon, formatTimestamp, handleLogClick, selectedLogId, itemHeight]);

  return (
    <div 
      ref={containerRef}
      className={`virtualized-log-list ${className}`}
      style={{ height, overflow: 'hidden' }}
    >
      <div
        ref={scrollRef}
        className="scroll-container"
        style={{ 
          height: '100%', 
          overflow: 'auto',
          willChange: 'transform'
        }}
        onScroll={handleScroll}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div
            className="visible-items"
            style={{
              position: 'absolute',
              top: offsetY,
              left: 0,
              right: 0
            }}
          >
            {visibleLogs.map((log, index) => 
              renderLogItem(log, visibleRange.start + index)
            )}
          </div>
        </div>
      </div>
      
      {/* Performance indicator */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute bottom-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
          {visibleLogs.length} / {logs.length} logs
        </div>
      )}
    </div>
  );
});

VirtualizedLogList.displayName = 'VirtualizedLogList';

export default VirtualizedLogList; 