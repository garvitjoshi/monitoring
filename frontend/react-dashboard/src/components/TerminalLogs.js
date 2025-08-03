import React, { useState, useEffect, useRef } from 'react';
import { FiTerminal, FiPlay, FiPause, FiTrash2, FiDownload, FiMaximize2, FiMinimize2 } from 'react-icons/fi';
import { format } from 'date-fns';
import { monitoringApi } from '../utils/api';

const TerminalLogs = () => {
  const [logs, setLogs] = useState([]);
  const [isRunning, setIsRunning] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const terminalRef = useRef(null);
  const eventSourceRef = useRef(null);

  // Handle ESC key to exit expanded mode
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExpanded]);

  // Load initial console logs
  const fetchInitialLogs = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching console logs...');
      const result = await monitoringApi.getConsoleLogs(1000);
      console.log('📥 Console logs response:', result);
      console.log('📊 Logs count:', result.logs?.length || 0);
      if (result.logs && result.logs.length > 0) {
        console.log('📝 Sample log entry:', result.logs[0]);
      }
      setLogs(result.logs || []);
    } catch (error) {
      console.error('❌ Failed to fetch console logs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get log color based on level
  const getLogColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'error': return '#ef4444';
      case 'warn': return '#f59e0b';
      case 'info': return '#10b981';
      case 'debug': return '#6366f1';
      default: return '#8b5cf6';
    }
  };

  // Get log prefix based on level
  const getLogPrefix = (level) => {
    switch (level?.toLowerCase()) {
      case 'error': return '[ERROR]';
      case 'warn': return '[WARN]';
      case 'info': return '[INFO]';
      case 'debug': return '[DEBUG]';
      default: return '[SYS]';
    }
  };

  // Load initial logs on component mount
  useEffect(() => {
    fetchInitialLogs();
  }, []);

  // Setup real-time console log streaming
  useEffect(() => {
    if (!isRunning) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    // Check if API is initialized
    if (!monitoringApi.isReady()) {
      console.log('⏳ Waiting for API initialization...');
      // Retry after a short delay
      const timer = setTimeout(() => {
        if (isRunning) {
          // This will trigger the effect again
          setIsRunning(false);
          setTimeout(() => setIsRunning(true), 100);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }

    console.log('🔌 Setting up console log stream...');
    const eventSource = monitoringApi.createConsoleStream();
    eventSourceRef.current = eventSource;
    
    console.log('🔌 EventSource created, setting up event handlers...');

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('📡 Console stream message:', data);
      
      if (data.type === 'console-log') {
        console.log('📝 New console log received:', data.data);
        setLogs(prev => [data.data, ...prev.slice(0, 999)]); // Keep only last 1000 logs
      } else if (data.type === 'console-cleared') {
        console.log('🗑️ Console logs cleared');
        setLogs([]);
      }
    };

    eventSource.onerror = (error) => {
      console.error('❌ Console log stream connection error:', error);
      setIsRunning(false);
    };

    return () => {
      console.log('🔌 Closing console log stream...');
      eventSource.close();
    };
  }, [isRunning]);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = 0;
    }
  }, [logs]);

  const toggleTerminal = () => {
    setIsRunning(!isRunning);
  };

  const clearLogs = async () => {
    try {
      await monitoringApi.clearConsoleLogs();
      setLogs([]);
    } catch (error) {
      console.error('Failed to clear console logs:', error);
    }
  };

  const exportLogs = () => {
    try {
      console.log('Exporting logs:', logs.length, 'logs found');
      
      if (logs.length === 0) {
        alert('No logs to export. Please wait for some logs to appear.');
        return;
      }

      const logText = logs.map(log => {
        // Handle console log data structure (has level, message, timestamp)
        const timestamp = log.timestamp ? format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss') : format(new Date(), 'yyyy-MM-dd HH:mm:ss');
        const prefix = getLogPrefix(log.level) || '[LOG]';
        const message = log.message || log.content || JSON.stringify(log);
        
        return `${timestamp} ${prefix} ${message}`;
      }).join('\n');
      
      console.log('Generated log text length:', logText.length);
      console.log('Sample log entry:', logs[0]);
      
      const blob = new Blob([logText], { type: 'text/plain; charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `terminal-logs-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}.txt`;
      a.style.display = 'none';
      
      // Append to body, click, and remove
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up the URL object
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 100);
      
      console.log('Export completed successfully');
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export logs. Please try again.');
    }
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div style={{
      height: isExpanded ? '80vh' : '400px',
      width: isExpanded ? 'calc(100vw - 32px)' : '100%',
      maxWidth: isExpanded ? 'none' : '100%',
      minWidth: isExpanded ? 'none' : 'auto',
      background: '#0f172a',
      border: '1px solid #334155',
      borderRadius: isExpanded ? '12px' : '12px',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Consolas, Monaco, "Courier New", monospace',
      boxShadow: isExpanded ? '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)' : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      position: isExpanded ? 'fixed' : 'relative',
      top: isExpanded ? '16px' : 'auto',
      left: isExpanded ? '16px' : 'auto',
      right: isExpanded ? '16px' : 'auto',
      zIndex: isExpanded ? 1000 : 'auto',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      overflow: 'hidden'
    }}>
      {/* Terminal Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
        padding: '8px 16px',
        borderBottom: '1px solid #475569',
        borderRadius: isExpanded ? '12px 12px 0 0' : '12px 12px 0 0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FiTerminal size={16} style={{ color: '#22d3ee' }} />
          <span style={{ color: '#f1f5f9', fontSize: '0.875rem', fontWeight: '600' }}>
            Terminal Logs {isExpanded && '(Expanded - Press ESC to exit)'}
          </span>
          <div style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isRunning ? '#10b981' : '#ef4444',
            animation: isRunning ? 'pulse 2s infinite' : 'none'
          }} />
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={toggleTerminal}
            style={{
              background: 'none',
              border: 'none',
              color: isRunning ? '#ef4444' : '#10b981',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'all 0.2s ease'
            }}
            title={isRunning ? 'Pause' : 'Resume'}
          >
            {isRunning ? <FiPause size={14} /> : <FiPlay size={14} />}
          </button>
          
          <button
            onClick={clearLogs}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'all 0.2s ease'
            }}
            title="Clear Logs"
          >
            <FiTrash2 size={14} />
          </button>
          
          <button
            onClick={exportLogs}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'all 0.2s ease'
            }}
            title="Export Logs"
          >
            <FiDownload size={14} />
          </button>
          
          <button
            onClick={toggleExpand}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'all 0.2s ease'
            }}
            title={isExpanded ? 'Minimize' : 'Expand to Full Screen'}
          >
            {isExpanded ? <FiMinimize2 size={14} /> : <FiMaximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Terminal Content */}
      <div
        ref={terminalRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '12px',
          backgroundColor: '#0f172a',
          fontSize: '0.75rem',
          lineHeight: '1.4',
          wordWrap: 'break-word',
          wordBreak: 'break-word'
        }}
      >
        {logs.length === 0 ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
            {loading ? 'Loading console logs...' : isRunning ? 'Waiting for console logs...' : 'Terminal paused'}
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              style={{
                marginBottom: '4px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                opacity: 0,
                animation: 'fadeIn 0.5s ease-in-out forwards',
                minWidth: 0,
                flexWrap: 'wrap'
              }}
            >
              <span style={{ 
                color: '#64748b', 
                fontSize: '0.7rem', 
                minWidth: '60px',
                flexShrink: 0
              }}>
                {format(new Date(log.timestamp), 'HH:mm:ss')}
              </span>
              <span style={{ 
                color: getLogColor(log.level), 
                fontWeight: '600', 
                minWidth: '60px',
                flexShrink: 0
              }}>
                {getLogPrefix(log.level)}
              </span>
              <span style={{ 
                color: '#e2e8f0', 
                flex: 1,
                minWidth: 0,
                overflowWrap: 'break-word',
                wordBreak: 'break-word'
              }}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default TerminalLogs; 