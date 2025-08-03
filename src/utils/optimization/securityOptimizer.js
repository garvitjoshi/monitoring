import EventEmitter from 'events';

/**
 * Security Optimizer for Monitoring Package
 * 
 * Phase 5 Features:
 * - Rate limiting and throttling
 * - Authentication and authorization
 * - Data sanitization and validation
 * - Security monitoring and threat detection
 * - IP blocking and whitelisting
 * - Request validation and filtering
 * - Security audit logging
 * - DDoS protection
 */
export class SecurityOptimizer extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      // Rate Limiting
      enableRateLimit: options.enableRateLimit ?? true,
      rateLimitWindow: options.rateLimitWindow || 60000, // 1 minute
      maxRequestsPerWindow: options.maxRequestsPerWindow || 100,
      burstLimit: options.burstLimit || 20,
      
      // Authentication
      enableAuth: options.enableAuth ?? true,
      authMethods: options.authMethods || ['api_key', 'jwt', 'basic'],
      sessionTimeout: options.sessionTimeout || 3600000, // 1 hour
      
      // Security Monitoring
      enableSecurityMonitoring: options.enableSecurityMonitoring ?? true,
      threatDetection: options.threatDetection ?? true,
      suspiciousPatterns: options.suspiciousPatterns || [
        'sql_injection',
        'xss_attack',
        'path_traversal',
        'command_injection'
      ],
      
      // IP Management
      enableIPBlocking: options.enableIPBlocking ?? true,
      blockedIPs: options.blockedIPs || [],
      whitelistedIPs: options.whitelistedIPs || [],
      maxFailedAttempts: options.maxFailedAttempts || 5,
      
      // Data Sanitization
      enableDataSanitization: options.enableDataSanitization ?? true,
      sanitizeInputs: options.sanitizeInputs ?? true,
      validateOutputs: options.validateOutputs ?? true,
      
      // Audit Logging
      enableAuditLogging: options.enableAuditLogging ?? true,
      logSecurityEvents: options.logSecurityEvents ?? true,
      auditRetention: options.auditRetention || 2592000000, // 30 days
      
      // DDoS Protection
      enableDDoSProtection: options.enableDDoSProtection ?? true,
      ddosThreshold: options.ddosThreshold || 1000, // requests per minute
      ddosWindow: options.ddosWindow || 60000, // 1 minute
      
      // Monitoring
      monitorInterval: options.monitorInterval || 30000, // 30 seconds
      
      ...options
    };
    
    this.metrics = {
      security: {
        blockedRequests: 0,
        suspiciousActivities: 0,
        failedAuthAttempts: 0,
        rateLimitHits: 0,
        ddosAttempts: 0
      },
      rateLimit: {
        activeLimits: new Map(),
        blockedIPs: new Set(),
        whitelistedIPs: new Set()
      },
      authentication: {
        activeSessions: new Map(),
        failedAttempts: new Map(),
        successfulLogins: 0,
        failedLogins: 0
      },
      monitoring: {
        threats: [],
        alerts: [],
        auditLog: []
      }
    };
    
    this.rateLimitStore = new Map();
    this.sessionStore = new Map();
    this.threatPatterns = new Map();
    this.monitorInterval = null;
    this.isMonitoring = false;
  }

  /**
   * Initialize security optimizer
   */
  async initialize() {
    console.log('🔒 Initializing Security Optimizer...');
    
    // Initialize rate limiting
    if (this.config.enableRateLimit) {
      await this.initializeRateLimiting();
    }
    
    // Initialize authentication
    if (this.config.enableAuth) {
      await this.initializeAuthentication();
    }
    
    // Initialize security monitoring
    if (this.config.enableSecurityMonitoring) {
      await this.initializeSecurityMonitoring();
    }
    
    // Initialize IP blocking
    if (this.config.enableIPBlocking) {
      await this.initializeIPBlocking();
    }
    
    // Start security monitoring
    this.startSecurityMonitoring();
    
    console.log('✅ Security Optimizer initialized');
    this.emit('initialized');
  }

  /**
   * Initialize rate limiting
   */
  async initializeRateLimiting() {
    console.log('🚦 Initializing rate limiting...');
    
    // Set up rate limit patterns
    this.setupRateLimitPatterns();
    
    console.log('✅ Rate limiting initialized');
  }

  /**
   * Setup rate limit patterns
   */
  setupRateLimitPatterns() {
    // Global rate limit
    this.metrics.rateLimit.activeLimits.set('global', {
      window: this.config.rateLimitWindow,
      maxRequests: this.config.maxRequestsPerWindow,
      currentRequests: 0,
      resetTime: Date.now() + this.config.rateLimitWindow
    });
    
    // Per-IP rate limit
    this.metrics.rateLimit.activeLimits.set('per_ip', {
      window: this.config.rateLimitWindow,
      maxRequests: this.config.maxRequestsPerWindow / 2,
      currentRequests: 0,
      resetTime: Date.now() + this.config.rateLimitWindow
    });
    
    // API endpoint rate limit
    this.metrics.rateLimit.activeLimits.set('api_endpoints', {
      window: this.config.rateLimitWindow,
      maxRequests: this.config.maxRequestsPerWindow * 2,
      currentRequests: 0,
      resetTime: Date.now() + this.config.rateLimitWindow
    });
  }

  /**
   * Initialize authentication
   */
  async initializeAuthentication() {
    console.log('🔐 Initializing authentication...');
    
    // Set up authentication methods
    for (const method of this.config.authMethods) {
      this.setupAuthMethod(method);
    }
    
    console.log(`✅ Authentication initialized with ${this.config.authMethods.length} methods`);
  }

  /**
   * Setup authentication method
   */
  setupAuthMethod(method) {
    switch (method) {
      case 'api_key':
        this.setupAPIKeyAuth();
        break;
      case 'jwt':
        this.setupJWTAuth();
        break;
      case 'basic':
        this.setupBasicAuth();
        break;
      default:
        console.warn(`⚠️ Unknown auth method: ${method}`);
    }
  }

  /**
   * Setup API key authentication
   */
  setupAPIKeyAuth() {
    // Simulate API key validation
    this.validateAPIKey = (apiKey) => {
      // In real implementation, validate against database
      return apiKey && apiKey.length >= 32;
    };
  }

  /**
   * Setup JWT authentication
   */
  setupJWTAuth() {
    // Simulate JWT validation
    this.validateJWT = (token) => {
      // In real implementation, verify JWT signature
      return token && token.split('.').length === 3;
    };
  }

  /**
   * Setup basic authentication
   */
  setupBasicAuth() {
    // Simulate basic auth validation
    this.validateBasicAuth = (credentials) => {
      // In real implementation, validate username/password
      return credentials && credentials.includes(':');
    };
  }

  /**
   * Initialize security monitoring
   */
  async initializeSecurityMonitoring() {
    console.log('🛡️ Initializing security monitoring...');
    
    // Set up threat patterns
    this.setupThreatPatterns();
    
    // Set up security alerts
    this.setupSecurityAlerts();
    
    console.log('✅ Security monitoring initialized');
  }

  /**
   * Setup threat patterns
   */
  setupThreatPatterns() {
    const patterns = {
      sql_injection: [
        /(\b(union|select|insert|update|delete|drop|create|alter)\b)/i,
        /(\b(or|and)\s+\d+\s*=\s*\d+)/i,
        /(\b(union|select).*from)/i
      ],
      xss_attack: [
        /<script[^>]*>.*?<\/script>/i,
        /javascript:/i,
        /on\w+\s*=/i
      ],
      path_traversal: [
        /\.\.\//,
        /\.\.\\/,
        /\/etc\/passwd/,
        /\/windows\/system32/
      ],
      command_injection: [
        /[;&|`$()]/,
        /(\b(cat|ls|rm|wget|curl|nc|telnet)\b)/i
      ]
    };
    
    for (const [threatType, patternList] of Object.entries(patterns)) {
      this.threatPatterns.set(threatType, patternList);
    }
  }

  /**
   * Setup security alerts
   */
  setupSecurityAlerts() {
    // Configure alert thresholds
    this.alertThresholds = {
      failedAuthAttempts: 5,
      suspiciousRequests: 10,
      rateLimitViolations: 20,
      ddosAttempts: 100
    };
  }

  /**
   * Initialize IP blocking
   */
  async initializeIPBlocking() {
    console.log('🚫 Initializing IP blocking...');
    
    // Load blocked IPs
    for (const ip of this.config.blockedIPs) {
      this.metrics.rateLimit.blockedIPs.add(ip);
    }
    
    // Load whitelisted IPs
    for (const ip of this.config.whitelistedIPs) {
      this.metrics.rateLimit.whitelistedIPs.add(ip);
    }
    
    console.log(`✅ IP blocking initialized (${this.config.blockedIPs.length} blocked, ${this.config.whitelistedIPs.length} whitelisted)`);
  }

  /**
   * Check rate limit for request
   */
  checkRateLimit(ip, endpoint = 'global') {
    if (!this.config.enableRateLimit) return { allowed: true };
    
    const key = `${ip}:${endpoint}`;
    const now = Date.now();
    
    // Get or create rate limit entry
    let rateLimit = this.rateLimitStore.get(key);
    if (!rateLimit) {
      rateLimit = {
        requests: 0,
        windowStart: now,
        blocked: false
      };
      this.rateLimitStore.set(key, rateLimit);
    }
    
    // Check if window has expired
    if (now - rateLimit.windowStart > this.config.rateLimitWindow) {
      rateLimit.requests = 0;
      rateLimit.windowStart = now;
      rateLimit.blocked = false;
    }
    
    // Check if IP is blocked
    if (this.metrics.rateLimit.blockedIPs.has(ip)) {
      this.metrics.security.blockedRequests++;
      this.emit('requestBlocked', { ip, reason: 'ip_blocked', endpoint });
      return { allowed: false, reason: 'ip_blocked' };
    }
    
    // Check if IP is whitelisted
    if (this.metrics.rateLimit.whitelistedIPs.has(ip)) {
      return { allowed: true, reason: 'whitelisted' };
    }
    
    // Check rate limit
    const limit = this.getRateLimit(endpoint);
    if (rateLimit.requests >= limit.maxRequests) {
      rateLimit.blocked = true;
      this.metrics.security.rateLimitHits++;
      this.emit('rateLimitExceeded', { ip, endpoint, limit: limit.maxRequests });
      return { allowed: false, reason: 'rate_limit_exceeded' };
    }
    
    // Allow request
    rateLimit.requests++;
    return { allowed: true };
  }

  /**
   * Get rate limit for endpoint
   */
  getRateLimit(endpoint) {
    const limits = {
      global: { maxRequests: this.config.maxRequestsPerWindow },
      per_ip: { maxRequests: this.config.maxRequestsPerWindow / 2 },
      api_endpoints: { maxRequests: this.config.maxRequestsPerWindow * 2 }
    };
    
    return limits[endpoint] || limits.global;
  }

  /**
   * Authenticate request
   */
  authenticateRequest(req) {
    if (!this.config.enableAuth) return { authenticated: true };
    
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      this.recordFailedAuth(req.ip, 'no_auth_header');
      return { authenticated: false, reason: 'no_auth_header' };
    }
    
    // Try different auth methods
    for (const method of this.config.authMethods) {
      const result = this.tryAuthMethod(method, authHeader, req);
      if (result.authenticated) {
        this.recordSuccessfulAuth(req.ip, method);
        return result;
      }
    }
    
    this.recordFailedAuth(req.ip, 'invalid_credentials');
    return { authenticated: false, reason: 'invalid_credentials' };
  }

  /**
   * Try authentication method
   */
  tryAuthMethod(method, authHeader, req) {
    switch (method) {
      case 'api_key':
        return this.tryAPIKeyAuth(authHeader);
      case 'jwt':
        return this.tryJWTAuth(authHeader);
      case 'basic':
        return this.tryBasicAuth(authHeader);
      default:
        return { authenticated: false, reason: 'unsupported_method' };
    }
  }

  /**
   * Try API key authentication
   */
  tryAPIKeyAuth(authHeader) {
    if (authHeader.startsWith('Bearer ')) {
      const apiKey = authHeader.substring(7);
      if (this.validateAPIKey(apiKey)) {
        return { authenticated: true, method: 'api_key' };
      }
    }
    return { authenticated: false, reason: 'invalid_api_key' };
  }

  /**
   * Try JWT authentication
   */
  tryJWTAuth(authHeader) {
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      if (this.validateJWT(token)) {
        return { authenticated: true, method: 'jwt' };
      }
    }
    return { authenticated: false, reason: 'invalid_jwt' };
  }

  /**
   * Try basic authentication
   */
  tryBasicAuth(authHeader) {
    if (authHeader.startsWith('Basic ')) {
      const credentials = authHeader.substring(6);
      if (this.validateBasicAuth(credentials)) {
        return { authenticated: true, method: 'basic' };
      }
    }
    return { authenticated: false, reason: 'invalid_basic_auth' };
  }

  /**
   * Record successful authentication
   */
  recordSuccessfulAuth(ip, method) {
    this.metrics.authentication.successfulLogins++;
    
    // Create session
    const sessionId = this.generateSessionId();
    const session = {
      id: sessionId,
      ip,
      method,
      createdAt: Date.now(),
      lastActivity: Date.now()
    };
    
    this.metrics.authentication.activeSessions.set(sessionId, session);
    
    this.emit('authSuccess', { ip, method, sessionId });
  }

  /**
   * Record failed authentication
   */
  recordFailedAuth(ip, reason) {
    this.metrics.authentication.failedLogins++;
    
    // Track failed attempts
    let failedAttempts = this.metrics.authentication.failedAttempts.get(ip) || 0;
    failedAttempts++;
    this.metrics.authentication.failedAttempts.set(ip, failedAttempts);
    
    // Block IP if too many failed attempts
    if (failedAttempts >= this.config.maxFailedAttempts) {
      this.blockIP(ip, 'too_many_failed_attempts');
    }
    
    this.metrics.security.failedAuthAttempts++;
    this.emit('authFailed', { ip, reason, failedAttempts });
  }

  /**
   * Generate session ID
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Block IP address
   */
  blockIP(ip, reason) {
    this.metrics.rateLimit.blockedIPs.add(ip);
    this.metrics.security.blockedRequests++;
    
    this.emit('ipBlocked', { ip, reason });
    console.log(`🚫 IP blocked: ${ip} (reason: ${reason})`);
  }

  /**
   * Unblock IP address
   */
  unblockIP(ip) {
    this.metrics.rateLimit.blockedIPs.delete(ip);
    this.metrics.authentication.failedAttempts.delete(ip);
    
    this.emit('ipUnblocked', { ip });
    console.log(`✅ IP unblocked: ${ip}`);
  }

  /**
   * Sanitize input data
   */
  sanitizeInput(data) {
    if (!this.config.enableDataSanitization) return data;
    
    if (typeof data === 'string') {
      return this.sanitizeString(data);
    } else if (typeof data === 'object') {
      return this.sanitizeObject(data);
    }
    
    return data;
  }

  /**
   * Sanitize string input
   */
  sanitizeString(str) {
    if (!str) return str;
    
    // Remove potentially dangerous characters
    let sanitized = str
      .replace(/[<>]/g, '') // Remove < and >
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .trim();
    
    return sanitized;
  }

  /**
   * Sanitize object input
   */
  sanitizeObject(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = this.sanitizeInput(value);
    }
    
    return sanitized;
  }

  /**
   * Detect threats in request
   */
  detectThreats(req) {
    if (!this.config.enableSecurityMonitoring) return [];
    
    const threats = [];
    const requestData = {
      url: req.url,
      method: req.method,
      headers: req.headers,
      body: req.body,
      query: req.query,
      params: req.params
    };
    
    // Check for threat patterns
    for (const [threatType, patterns] of this.threatPatterns) {
      for (const pattern of patterns) {
        if (this.checkThreatPattern(requestData, pattern)) {
          threats.push({
            type: threatType,
            pattern: pattern.toString(),
            severity: 'high',
            timestamp: Date.now(),
            requestData
          });
        }
      }
    }
    
    if (threats.length > 0) {
      this.metrics.security.suspiciousActivities++;
      this.emit('threatDetected', threats);
    }
    
    return threats;
  }

  /**
   * Check threat pattern in request data
   */
  checkThreatPattern(requestData, pattern) {
    const dataString = JSON.stringify(requestData).toLowerCase();
    return pattern.test(dataString);
  }

  /**
   * Start security monitoring
   */
  startSecurityMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.monitorInterval = setInterval(() => {
      this.performSecurityChecks();
    }, this.config.monitorInterval);
    
    console.log('🛡️ Security monitoring started');
  }

  /**
   * Stop security monitoring
   */
  stopSecurityMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
    
    this.isMonitoring = false;
    console.log('🛡️ Security monitoring stopped');
  }

  /**
   * Perform security checks
   */
  performSecurityChecks() {
    try {
      // Check for DDoS attacks
      this.checkDDoSAttack();
      
      // Clean up old sessions
      this.cleanupSessions();
      
      // Update security metrics
      this.updateSecurityMetrics();
      
    } catch (error) {
      console.error('❌ Security check failed:', error);
    }
  }

  /**
   * Check for DDoS attack
   */
  checkDDoSAttack() {
    if (!this.config.enableDDoSProtection) return;
    
    const now = Date.now();
    const windowStart = now - this.config.ddosWindow;
    
    // Count requests in window
    let totalRequests = 0;
    for (const [key, rateLimit] of this.rateLimitStore) {
      if (rateLimit.windowStart >= windowStart) {
        totalRequests += rateLimit.requests;
      }
    }
    
    if (totalRequests > this.config.ddosThreshold) {
      this.metrics.security.ddosAttempts++;
      this.emit('ddosDetected', {
        totalRequests,
        threshold: this.config.ddosThreshold,
        window: this.config.ddosWindow
      });
    }
  }

  /**
   * Clean up old sessions
   */
  cleanupSessions() {
    const now = Date.now();
    const timeout = this.config.sessionTimeout;
    
    for (const [sessionId, session] of this.metrics.authentication.activeSessions) {
      if (now - session.lastActivity > timeout) {
        this.metrics.authentication.activeSessions.delete(sessionId);
      }
    }
  }

  /**
   * Update security metrics
   */
  updateSecurityMetrics() {
    // Update active sessions count
    const activeSessions = this.metrics.authentication.activeSessions.size;
    
    // Update blocked IPs count
    const blockedIPs = this.metrics.rateLimit.blockedIPs.size;
    
    this.emit('metricsUpdated', {
      activeSessions,
      blockedIPs,
      securityMetrics: this.metrics.security
    });
  }

  /**
   * Get security statistics
   */
  getSecurityStats() {
    return {
      security: { ...this.metrics.security },
      rateLimit: {
        activeLimits: this.metrics.rateLimit.activeLimits.size,
        blockedIPs: this.metrics.rateLimit.blockedIPs.size,
        whitelistedIPs: this.metrics.rateLimit.whitelistedIPs.size
      },
      authentication: {
        activeSessions: this.metrics.authentication.activeSessions.size,
        successfulLogins: this.metrics.authentication.successfulLogins,
        failedLogins: this.metrics.authentication.failedLogins
      },
      monitoring: {
        threats: this.metrics.monitoring.threats.length,
        alerts: this.metrics.monitoring.alerts.length,
        auditLog: this.metrics.monitoring.auditLog.length
      }
    };
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus() {
    const status = {};
    
    for (const [key, limit] of this.metrics.rateLimit.activeLimits) {
      status[key] = {
        maxRequests: limit.maxRequests,
        currentRequests: limit.currentRequests,
        resetTime: limit.resetTime
      };
    }
    
    return status;
  }

  /**
   * Get authentication status
   */
  getAuthenticationStatus() {
    return {
      methods: this.config.authMethods,
      activeSessions: this.metrics.authentication.activeSessions.size,
      failedAttempts: this.metrics.authentication.failedAttempts.size
    };
  }

  /**
   * Shutdown security optimizer
   */
  async shutdown() {
    console.log('🛑 Shutting down Security Optimizer...');
    
    this.stopSecurityMonitoring();
    
    // Clear all data
    this.rateLimitStore.clear();
    this.sessionStore.clear();
    this.threatPatterns.clear();
    this.metrics.authentication.activeSessions.clear();
    this.metrics.authentication.failedAttempts.clear();
    this.metrics.rateLimit.blockedIPs.clear();
    this.metrics.rateLimit.whitelistedIPs.clear();
    
    console.log('✅ Security Optimizer shut down');
    this.emit('shutdown');
  }
}

export default SecurityOptimizer; 