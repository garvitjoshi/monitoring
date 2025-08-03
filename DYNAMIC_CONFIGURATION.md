# 🎯 Dynamic Configuration System

## Overview

The monitoring system now uses **dynamic configuration** where the frontend fetches monitoring routes and settings from the backend instead of hardcoding them. This allows for flexible deployment and configuration management.

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │
│   React App     │    │   Express App   │
│                 │    │                 │
│ 1. Initialize   │───▶│ /monitoring/    │
│ 2. Fetch Config │    │ config          │
│ 3. Use Routes   │    │                 │
└─────────────────┘    └─────────────────┘
```

## 🔧 How It Works

### 1. **Backend Configuration Endpoint**

The backend provides a `/monitoring/config` endpoint that returns:

```json
{
  "baseUrl": "/monitoring",
  "routes": {
    "health": "/health",
    "logs": "/logs", 
    "metrics": "/metrics",
    "console": "/console-logs",
    "stream": "/stream",
    "consoleStream": "/console-stream",
    "export": "/export",
    "analytics": {
      "routes": "/analytics/routes",
      "errors": "/analytics/errors"
    },
    "debug": {
      "route": "/debug/route",
      "performance": "/performance/route"
    }
  },
  "projectName": "sherlock-monitoring",
  "instanceId": "instance-ynlybgfjs",
  "level": "level3",
  "timestamp": "2025-08-03T06:46:08.971Z"
}
```

### 2. **Frontend Dynamic API**

The frontend `MonitoringAPI` class:

```javascript
class MonitoringAPI {
  constructor() {
    this.config = null;
    this.baseUrl = null;
    this.routes = null;
  }

  // Initialize by fetching config from backend
  async initialize() {
    try {
      const response = await fetch('/monitoring/config');
      if (response.ok) {
        this.config = await response.json();
        this.baseUrl = this.config.baseUrl || '/monitoring';
        this.routes = this.config.routes || {};
        console.log('✅ Dynamic monitoring config loaded:', this.config);
        return;
      }
    } catch (error) {
      console.log('⚠️ Could not fetch dynamic config, using fallback');
    }

    // Fallback configuration
    this.baseUrl = '/monitoring';
    this.routes = { /* default routes */ };
  }

  // Use dynamic routes
  async getMetrics() {
    return this.request(this.routes.metrics);
  }

  async getHealth() {
    return this.request(this.routes.health);
  }
}
```

### 3. **App Initialization**

The React app initializes the API configuration:

```javascript
function App() {
  // Initialize API configuration
  useEffect(() => {
    const initializeAPI = async () => {
      try {
        await monitoringApi.initialize();
        console.log('✅ API configuration initialized');
      } catch (error) {
        console.error('❌ Failed to initialize API configuration:', error);
      }
    };
    
    initializeAPI();
  }, []);

  // Rest of the app...
}
```

## 🚀 Benefits

### ✅ **Flexible Deployment**
- Frontend can connect to any backend with monitoring
- No hardcoded URLs or routes
- Easy to switch between environments

### ✅ **Configuration Management**
- Backend controls all monitoring routes
- Easy to add new endpoints
- Version control for API changes

### ✅ **Error Handling**
- Graceful fallback to default configuration
- Clear error messages for debugging
- Robust connection handling

### ✅ **Development Friendly**
- Hot reloading of configuration
- Easy testing with different backends
- Clear separation of concerns

## 📊 Route Mapping

| Frontend Method | Dynamic Route | Backend Endpoint |
|----------------|---------------|------------------|
| `getMetrics()` | `routes.metrics` | `/monitoring/metrics` |
| `getHealth()` | `routes.health` | `/monitoring/health` |
| `getLogs()` | `routes.logs` | `/monitoring/logs` |
| `getConsoleLogs()` | `routes.console` | `/monitoring/console-logs` |
| `createLogStream()` | `routes.stream` | `/monitoring/stream` |
| `createConsoleStream()` | `routes.consoleStream` | `/monitoring/console-stream` |

## 🔧 Configuration Options

### Backend Configuration

```javascript
// In your Express app
await MonitoringService.integrate(app, {
  basePath: '/monitoring',           // Base path for all monitoring routes
  projectName: 'my-app',             // Application name
  verbose: true,                     // Detailed logging
  database: {                        // MongoDB configuration
    type: 'mongodb',
    url: 'mongodb://localhost:27017',
    database: 'my-app-db'
  }
});
```

### Frontend Configuration

```javascript
// The frontend automatically fetches configuration
await monitoringApi.initialize();

// Access current configuration
const config = monitoringApi.getConfig();
console.log('Current config:', config);
```

## 🧪 Testing

### Test Configuration Endpoint

```bash
# Test the configuration endpoint
curl http://localhost:4000/monitoring/config

# Expected response:
{
  "baseUrl": "/monitoring",
  "routes": { /* route definitions */ },
  "projectName": "sherlock-test-server",
  "instanceId": "instance-xxx",
  "level": "level3"
}
```

### Test Frontend Integration

```javascript
// In browser console
await monitoringApi.initialize();
console.log(monitoringApi.getConfig());

// Test API calls
const metrics = await monitoringApi.getMetrics();
const health = await monitoringApi.getHealth();
```

## 🔄 Migration from Hardcoded Routes

### Before (Hardcoded)
```javascript
const API_BASE = 'http://localhost:3001/monitoring';

async getMetrics() {
  return this.request('/metrics');
}
```

### After (Dynamic)
```javascript
async getMetrics() {
  return this.request(this.routes.metrics);
}
```

## 🎯 Use Cases

### 1. **Multi-Environment Deployment**
```javascript
// Development
baseUrl: '/monitoring'
routes: { health: '/health', ... }

// Production  
baseUrl: '/api/monitoring'
routes: { health: '/health', ... }

// Staging
baseUrl: '/staging/monitoring'  
routes: { health: '/health', ... }
```

### 2. **Custom Route Configuration**
```javascript
// Backend can customize routes
routes: {
  health: '/status',           // Custom health endpoint
  logs: '/api/logs',          // Custom logs endpoint
  metrics: '/stats',          // Custom metrics endpoint
  // ... other custom routes
}
```

### 3. **Version Control**
```javascript
// Backend can version routes
routes: {
  health: '/v1/health',
  logs: '/v2/logs',
  metrics: '/v1/metrics'
}
```

## 🔒 Security

### ✅ **CORS Handling**
- Frontend respects CORS policies
- Backend controls allowed origins
- Secure cross-origin requests

### ✅ **Error Handling**
- Graceful fallback on connection errors
- Clear error messages for debugging
- No sensitive data exposure

### ✅ **Configuration Validation**
- Backend validates configuration
- Frontend validates received config
- Type checking for route definitions

## 📈 Performance

### ✅ **Caching**
- Configuration cached after first fetch
- Reduced API calls
- Fast subsequent requests

### ✅ **Lazy Loading**
- Configuration loaded on demand
- No blocking during app startup
- Progressive enhancement

### ✅ **Error Recovery**
- Automatic retry on failure
- Fallback to default configuration
- Graceful degradation

---

**🎉 This dynamic configuration system provides maximum flexibility and maintainability for the monitoring dashboard!** 