import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * WebSocket Hook for Real-time Updates
 * 
 * Features:
 * - Automatic reconnection
 * - Connection status tracking
 * - Message queuing during disconnection
 * - Error handling and recovery
 * - Performance optimization
 */
export const useWebSocket = (url, options = {}) => {
  const {
    autoReconnect = true,
    reconnectInterval = 5000,
    maxReconnectAttempts = 10,
    onMessage,
    onOpen,
    onClose,
    onError,
    protocols = []
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const messageQueueRef = useRef([]);
  const isConnectingRef = useRef(false);

  // Create WebSocket connection
  const connect = useCallback(() => {
    if (isConnectingRef.current || isConnected) return;

    try {
      isConnectingRef.current = true;
      setConnectionStatus('connecting');
      setError(null);

      wsRef.current = new WebSocket(url, protocols);

      wsRef.current.onopen = () => {
        console.log('🔌 WebSocket connected');
        setIsConnected(true);
        setConnectionStatus('connected');
        setReconnectAttempts(0);
        isConnectingRef.current = false;

        // Send queued messages
        while (messageQueueRef.current.length > 0) {
          const message = messageQueueRef.current.shift();
          sendMessage(message);
        }

        if (onOpen) onOpen();
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          if (onMessage) onMessage(data);
        } catch (err) {
          console.error('❌ Failed to parse WebSocket message:', err);
          setError('Invalid message format');
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('🔌 WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        setConnectionStatus('disconnected');
        isConnectingRef.current = false;

        if (onClose) onClose(event);

        // Auto-reconnect if enabled and not manually closed
        if (autoReconnect && event.code !== 1000 && reconnectAttempts < maxReconnectAttempts) {
          scheduleReconnect();
        }
      };

      wsRef.current.onerror = (event) => {
        console.error('❌ WebSocket error:', event);
        setError('Connection error');
        setConnectionStatus('error');
        isConnectingRef.current = false;

        if (onError) onError(event);
      };

    } catch (err) {
      console.error('❌ Failed to create WebSocket:', err);
      setError(err.message);
      setConnectionStatus('error');
      isConnectingRef.current = false;
    }
  }, [url, protocols, autoReconnect, reconnectAttempts, maxReconnectAttempts, onOpen, onMessage, onClose, onError]);

  // Schedule reconnection
  const scheduleReconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    setReconnectAttempts(prev => prev + 1);
    setConnectionStatus('reconnecting');

    reconnectTimeoutRef.current = setTimeout(() => {
      console.log(`🔄 Attempting to reconnect (${reconnectAttempts + 1}/${maxReconnectAttempts})`);
      connect();
    }, reconnectInterval);
  }, [connect, reconnectInterval, reconnectAttempts, maxReconnectAttempts]);

  // Send message
  const sendMessage = useCallback((message) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      // Queue message for later if not connected
      messageQueueRef.current.push(message);
      return false;
    }

    try {
      const data = typeof message === 'string' ? message : JSON.stringify(message);
      wsRef.current.send(data);
      return true;
    } catch (err) {
      console.error('❌ Failed to send WebSocket message:', err);
      setError('Failed to send message');
      return false;
    }
  }, []);

  // Disconnect
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
    }

    setIsConnected(false);
    setConnectionStatus('disconnected');
    setReconnectAttempts(0);
    isConnectingRef.current = false;
  }, []);

  // Subscribe to specific events
  const subscribe = useCallback((event, callback) => {
    const message = {
      type: 'subscribe',
      event,
      callback: callback.toString() // Convert function to string for transmission
    };
    return sendMessage(message);
  }, [sendMessage]);

  // Unsubscribe from events
  const unsubscribe = useCallback((event) => {
    const message = {
      type: 'unsubscribe',
      event
    };
    return sendMessage(message);
  }, [sendMessage]);

  // Initialize connection
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  return {
    isConnected,
    connectionStatus,
    lastMessage,
    error,
    reconnectAttempts,
    sendMessage,
    subscribe,
    unsubscribe,
    disconnect,
    connect
  };
};

export default useWebSocket; 