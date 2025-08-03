import EventEmitter from 'events';
import WebSocket from 'ws';

/**
 * Real-time Streaming Optimizer for Monitoring Package
 * 
 * Phase 3 Features:
 * - WebSocket connection pooling and management
 * - Server-Sent Events (SSE) optimization
 * - Real-time data streaming with compression
 * - Connection health monitoring
 * - Message batching and throttling
 * - Fallback mechanisms
 * - Performance analytics
 */
export class RealTimeOptimizer extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      // WebSocket configuration
      maxConnections: options.maxConnections || 100,
      connectionTimeout: options.connectionTimeout || 30000,
      heartbeatInterval: options.heartbeatInterval || 30000,
      reconnectAttempts: options.reconnectAttempts || 5,
      reconnectDelay: options.reconnectDelay || 1000,
      
      // SSE configuration
      sseRetryTimeout: options.sseRetryTimeout || 5000,
      sseMaxRetries: options.sseMaxRetries || 3,
      
      // Message optimization
      enableCompression: options.enableCompression ?? true,
      enableBatching: options.enableBatching ?? true,
      batchSize: options.batchSize || 50,
      batchTimeout: options.batchTimeout || 1000,
      throttleInterval: options.throttleInterval || 100,
      
      // Performance monitoring
      monitorInterval: options.monitorInterval || 10000,
      enableAnalytics: options.enableAnalytics ?? true,
      
      // Fallback configuration
      enableFallback: options.enableFallback ?? true,
      fallbackTimeout: options.fallbackTimeout || 5000,
      
      ...options
    };
    
    this.metrics = {
      connections: {
        active: 0,
        total: 0,
        errors: 0,
        reconnects: 0
      },
      messages: {
        sent: 0,
        received: 0,
        batched: 0,
        compressed: 0,
        errors: 0
      },
      performance: {
        averageLatency: 0,
        messageRate: 0,
        compressionRatio: 0,
        connectionUtilization: 0
      },
      streaming: {
        sseConnections: 0,
        websocketConnections: 0,
        fallbackUsage: 0
      }
    };
    
    this.connections = new Map();
    this.messageQueue = [];
    this.batchTimer = null;
    this.monitorInterval = null;
    this.isMonitoring = false;
    this.compressionCache = new Map();
  }

  /**
   * Initialize real-time optimizer
   */
  async initialize() {
    console.log('🌊 Initializing Real-time Streaming Optimizer...');
    
    // Start performance monitoring
    this.startPerformanceMonitoring();
    
    // Initialize message batching
    if (this.config.enableBatching) {
      this.initializeMessageBatching();
    }
    
    console.log('✅ Real-time Streaming Optimizer initialized');
    this.emit('initialized');
  }

  /**
   * Create optimized WebSocket connection
   */
  async createWebSocketConnection(url, options = {}) {
    const connectionId = `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      const connection = {
        id: connectionId,
        url,
        type: 'websocket',
        status: 'connecting',
        createdAt: Date.now(),
        lastHeartbeat: Date.now(),
        reconnectAttempts: 0,
        messages: {
          sent: 0,
          received: 0,
          errors: 0
        }
      };
      
      // Create WebSocket with optimizations
      const ws = new WebSocket(url, {
        ...options,
        handshakeTimeout: this.config.connectionTimeout,
        perMessageDeflate: this.config.enableCompression
      });
      
      // Set up connection event handlers
      ws.on('open', () => {
        connection.status = 'connected';
        connection.lastHeartbeat = Date.now();
        this.metrics.connections.active++;
        this.metrics.connections.total++;
        
        console.log(`🔗 WebSocket connected: ${connectionId}`);
        this.emit('connectionEstablished', connection);
        
        // Start heartbeat
        this.startHeartbeat(connection, ws);
      });
      
      ws.on('message', (data) => {
        this.handleIncomingMessage(connection, data);
      });
      
      ws.on('error', (error) => {
        this.handleConnectionError(connection, error);
      });
      
      ws.on('close', (code, reason) => {
        this.handleConnectionClose(connection, code, reason);
      });
      
      connection.ws = ws;
      this.connections.set(connectionId, connection);
      
      return connection;
      
    } catch (error) {
      console.error(`❌ Failed to create WebSocket connection: ${error.message}`);
      this.metrics.connections.errors++;
      throw error;
    }
  }

  /**
   * Create optimized SSE connection
   */
  async createSSEConnection(url, options = {}) {
    const connectionId = `sse_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      const connection = {
        id: connectionId,
        url,
        type: 'sse',
        status: 'connecting',
        createdAt: Date.now(),
        retryAttempts: 0,
        messages: {
          received: 0,
          errors: 0
        }
      };
      
      // Create EventSource with optimizations
      const eventSource = new EventSource(url, {
        ...options
      });
      
      // Set up SSE event handlers
      eventSource.onopen = () => {
        connection.status = 'connected';
        this.metrics.streaming.sseConnections++;
        this.metrics.connections.total++;
        
        console.log(`📡 SSE connected: ${connectionId}`);
        this.emit('sseEstablished', connection);
      };
      
      eventSource.onmessage = (event) => {
        this.handleSSEMessage(connection, event);
      };
      
      eventSource.onerror = (error) => {
        this.handleSSEError(connection, error);
      };
      
      connection.eventSource = eventSource;
      this.connections.set(connectionId, connection);
      
      return connection;
      
    } catch (error) {
      console.error(`❌ Failed to create SSE connection: ${error.message}`);
      this.metrics.connections.errors++;
      throw error;
    }
  }

  /**
   * Send optimized message
   */
  async sendMessage(connectionId, message, options = {}) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection ${connectionId} not found`);
    }
    
    try {
      // Apply message optimizations
      const optimizedMessage = await this.optimizeMessage(message, options);
      
      if (connection.type === 'websocket' && connection.ws) {
        // Send via WebSocket
        connection.ws.send(optimizedMessage);
        connection.messages.sent++;
        this.metrics.messages.sent++;
        
      } else if (connection.type === 'sse') {
        // SSE is read-only, use fallback
        console.warn('⚠️ SSE connections are read-only, using fallback');
        this.useFallback(connection, optimizedMessage);
      }
      
      this.emit('messageSent', { connectionId, message: optimizedMessage });
      
    } catch (error) {
      console.error(`❌ Failed to send message: ${error.message}`);
      connection.messages.errors++;
      this.metrics.messages.errors++;
      this.emit('messageError', { connectionId, error });
    }
  }

  /**
   * Optimize message for transmission
   */
  async optimizeMessage(message, options = {}) {
    let optimized = message;
    
    // Apply compression if enabled
    if (this.config.enableCompression && typeof message === 'string') {
      optimized = await this.compressMessage(message);
    }
    
    // Apply batching if enabled
    if (this.config.enableBatching && options.batch) {
      this.addToBatch(optimized);
      return null; // Message will be sent with batch
    }
    
    return optimized;
  }

  /**
   * Compress message using simple compression
   */
  async compressMessage(message) {
    // Simple compression for demo (replace with actual compression)
    const compressed = message.replace(/\s+/g, ' ').trim();
    const ratio = compressed.length / message.length;
    
    this.metrics.performance.compressionRatio = 
      (this.metrics.performance.compressionRatio + ratio) / 2;
    
    this.metrics.messages.compressed++;
    return compressed;
  }

  /**
   * Initialize message batching
   */
  initializeMessageBatching() {
    this.batchTimer = setInterval(() => {
      this.processBatch();
    }, this.config.batchTimeout);
  }

  /**
   * Add message to batch
   */
  addToBatch(message) {
    this.messageQueue.push(message);
    
    if (this.messageQueue.length >= this.config.batchSize) {
      this.processBatch();
    }
  }

  /**
   * Process message batch
   */
  processBatch() {
    if (this.messageQueue.length === 0) return;
    
    const batch = this.messageQueue.splice(0, this.config.batchSize);
    const batchedMessage = {
      type: 'batch',
      messages: batch,
      timestamp: Date.now(),
      count: batch.length
    };
    
    // Send batch to all active connections
    for (const [connectionId, connection] of this.connections) {
      if (connection.status === 'connected') {
        this.sendMessage(connectionId, JSON.stringify(batchedMessage));
      }
    }
    
    this.metrics.messages.batched += batch.length;
    this.emit('batchProcessed', { count: batch.length });
  }

  /**
   * Handle incoming message
   */
  handleIncomingMessage(connection, data) {
    try {
      const message = typeof data === 'string' ? JSON.parse(data) : data;
      
      connection.messages.received++;
      this.metrics.messages.received++;
      
      // Update performance metrics
      this.updatePerformanceMetrics(connection);
      
      this.emit('messageReceived', { connectionId: connection.id, message });
      
    } catch (error) {
      console.error(`❌ Failed to parse incoming message: ${error.message}`);
      connection.messages.errors++;
      this.metrics.messages.errors++;
    }
  }

  /**
   * Handle SSE message
   */
  handleSSEMessage(connection, event) {
    try {
      const message = {
        type: event.type || 'message',
        data: event.data,
        timestamp: Date.now()
      };
      
      connection.messages.received++;
      this.metrics.messages.received++;
      
      this.emit('sseMessageReceived', { connectionId: connection.id, message });
      
    } catch (error) {
      console.error(`❌ Failed to handle SSE message: ${error.message}`);
      connection.messages.errors++;
      this.metrics.messages.errors++;
    }
  }

  /**
   * Start heartbeat for WebSocket connection
   */
  startHeartbeat(connection, ws) {
    const heartbeatInterval = setInterval(() => {
      if (connection.status === 'connected' && ws.readyState === WebSocket.OPEN) {
        try {
          ws.ping();
          connection.lastHeartbeat = Date.now();
        } catch (error) {
          console.error(`❌ Heartbeat failed for ${connection.id}: ${error.message}`);
          this.handleConnectionError(connection, error);
        }
      } else {
        clearInterval(heartbeatInterval);
      }
    }, this.config.heartbeatInterval);
    
    connection.heartbeatInterval = heartbeatInterval;
  }

  /**
   * Handle connection error
   */
  handleConnectionError(connection, error) {
    console.error(`❌ Connection error for ${connection.id}: ${error.message}`);
    
    connection.status = 'error';
    connection.messages.errors++;
    this.metrics.connections.errors++;
    
    this.emit('connectionError', { connectionId: connection.id, error });
    
    // Attempt reconnection for WebSocket
    if (connection.type === 'websocket' && connection.reconnectAttempts < this.config.reconnectAttempts) {
      this.attemptReconnection(connection);
    }
  }

  /**
   * Handle connection close
   */
  handleConnectionClose(connection, code, reason) {
    console.log(`🔌 Connection closed: ${connection.id} (${code}: ${reason})`);
    
    connection.status = 'closed';
    this.metrics.connections.active--;
    
    if (connection.heartbeatInterval) {
      clearInterval(connection.heartbeatInterval);
    }
    
    this.emit('connectionClosed', { connectionId: connection.id, code, reason });
  }

  /**
   * Handle SSE error
   */
  handleSSEError(connection, error) {
    console.error(`❌ SSE error for ${connection.id}: ${error.message}`);
    
    connection.status = 'error';
    connection.messages.errors++;
    this.metrics.connections.errors++;
    
    this.emit('sseError', { connectionId: connection.id, error });
    
    // Attempt reconnection for SSE
    if (connection.retryAttempts < this.config.sseMaxRetries) {
      this.attemptSSEReconnection(connection);
    }
  }

  /**
   * Attempt WebSocket reconnection
   */
  async attemptReconnection(connection) {
    connection.reconnectAttempts++;
    connection.status = 'reconnecting';
    
    console.log(`🔄 Attempting reconnection for ${connection.id} (attempt ${connection.reconnectAttempts})`);
    
    setTimeout(async () => {
      try {
        const newConnection = await this.createWebSocketConnection(connection.url);
        this.connections.delete(connection.id);
        this.connections.set(newConnection.id, newConnection);
        
        this.metrics.connections.reconnects++;
        this.emit('reconnectionSuccessful', { oldId: connection.id, newId: newConnection.id });
        
      } catch (error) {
        console.error(`❌ Reconnection failed for ${connection.id}: ${error.message}`);
        this.emit('reconnectionFailed', { connectionId: connection.id, error });
      }
    }, this.config.reconnectDelay * connection.reconnectAttempts);
  }

  /**
   * Attempt SSE reconnection
   */
  attemptSSEReconnection(connection) {
    connection.retryAttempts++;
    connection.status = 'reconnecting';
    
    console.log(`🔄 Attempting SSE reconnection for ${connection.id} (attempt ${connection.retryAttempts})`);
    
    setTimeout(() => {
      try {
        const newConnection = this.createSSEConnection(connection.url);
        this.connections.delete(connection.id);
        this.connections.set(newConnection.id, newConnection);
        
        this.metrics.connections.reconnects++;
        this.emit('sseReconnectionSuccessful', { oldId: connection.id, newId: newConnection.id });
        
      } catch (error) {
        console.error(`❌ SSE reconnection failed for ${connection.id}: ${error.message}`);
        this.emit('sseReconnectionFailed', { connectionId: connection.id, error });
      }
    }, this.config.sseRetryTimeout * connection.retryAttempts);
  }

  /**
   * Use fallback mechanism
   */
  useFallback(connection, message) {
    if (!this.config.enableFallback) return;
    
    console.log(`🔄 Using fallback for ${connection.id}`);
    this.metrics.streaming.fallbackUsage++;
    
    // Simulate fallback (HTTP POST, polling, etc.)
    setTimeout(() => {
      this.emit('fallbackUsed', { connectionId: connection.id, message });
    }, this.config.fallbackTimeout);
  }

  /**
   * Update performance metrics
   */
  updatePerformanceMetrics(connection) {
    const now = Date.now();
    const latency = now - connection.lastHeartbeat;
    
    // Update average latency
    const totalMessages = this.metrics.messages.received;
    this.metrics.performance.averageLatency = 
      (this.metrics.performance.averageLatency * (totalMessages - 1) + latency) / totalMessages;
    
    // Update message rate
    this.metrics.performance.messageRate = 
      this.metrics.messages.received / (now - this.startTime) * 1000;
    
    // Update connection utilization
    this.metrics.performance.connectionUtilization = 
      this.metrics.connections.active / this.config.maxConnections;
  }

  /**
   * Start performance monitoring
   */
  startPerformanceMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.startTime = Date.now();
    
    this.monitorInterval = setInterval(() => {
      this.checkPerformance();
    }, this.config.monitorInterval);
    
    console.log('📊 Real-time performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopPerformanceMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
    
    this.isMonitoring = false;
    console.log('📊 Real-time performance monitoring stopped');
  }

  /**
   * Check performance and emit warnings
   */
  checkPerformance() {
    const stats = this.getRealTimeStats();
    
    // Check connection utilization
    if (stats.performance.connectionUtilization > 0.8) {
      const warning = {
        type: 'high_connection_utilization',
        utilization: stats.performance.connectionUtilization,
        timestamp: Date.now()
      };
      
      console.warn(`⚠️ High connection utilization: ${(stats.performance.connectionUtilization * 100).toFixed(1)}%`);
      this.emit('performanceWarning', warning);
    }
    
    // Check message rate
    if (stats.performance.messageRate > 1000) {
      const warning = {
        type: 'high_message_rate',
        messageRate: stats.performance.messageRate,
        timestamp: Date.now()
      };
      
      console.warn(`⚠️ High message rate: ${stats.performance.messageRate.toFixed(1)} msg/s`);
      this.emit('performanceWarning', warning);
    }
    
    // Check latency
    if (stats.performance.averageLatency > 1000) {
      const warning = {
        type: 'high_latency',
        averageLatency: stats.performance.averageLatency,
        timestamp: Date.now()
      };
      
      console.warn(`⚠️ High average latency: ${stats.performance.averageLatency}ms`);
      this.emit('performanceWarning', warning);
    }
    
    this.emit('performanceUpdate', stats);
  }

  /**
   * Get real-time statistics
   */
  getRealTimeStats() {
    return {
      connections: { ...this.metrics.connections },
      messages: { ...this.metrics.messages },
      performance: { ...this.metrics.performance },
      streaming: { ...this.metrics.streaming },
      activeConnections: this.connections.size
    };
  }

  /**
   * Get connection status
   */
  getConnectionStatus(connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection) return null;
    
    return {
      id: connection.id,
      type: connection.type,
      status: connection.status,
      url: connection.url,
      createdAt: connection.createdAt,
      lastHeartbeat: connection.lastHeartbeat,
      messages: connection.messages,
      reconnectAttempts: connection.reconnectAttempts || connection.retryAttempts || 0
    };
  }

  /**
   * Close connection
   */
  closeConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;
    
    if (connection.type === 'websocket' && connection.ws) {
      connection.ws.close();
    } else if (connection.type === 'sse' && connection.eventSource) {
      connection.eventSource.close();
    }
    
    this.connections.delete(connectionId);
    console.log(`🔌 Connection closed: ${connectionId}`);
  }

  /**
   * Shutdown real-time optimizer
   */
  async shutdown() {
    console.log('🛑 Shutting down Real-time Streaming Optimizer...');
    
    this.stopPerformanceMonitoring();
    
    // Clear batch timer
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
    }
    
    // Close all connections
    for (const [connectionId, connection] of this.connections) {
      this.closeConnection(connectionId);
    }
    
    this.connections.clear();
    this.messageQueue.length = 0;
    this.compressionCache.clear();
    
    console.log('✅ Real-time Streaming Optimizer shut down');
    this.emit('shutdown');
  }
}

export default RealTimeOptimizer; 