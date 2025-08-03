# 🎯 Multi-Level Monitoring System

## Overview

The monitoring system supports **three levels** of monitoring with different database sharing strategies:

- **Level 1/2**: Instance-specific logs (port/pod isolation)
- **Level 3**: Shared database logs (cross-instance monitoring)

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Level 1/2     │    │   Level 1/2     │    │   Level 3       │
│   (Isolated)    │    │   (Isolated)    │    │   (Shared)      │
│                 │    │                 │    │                 │
│ Database:       │    │ Database:       │    │ Database:       │
│ level1-app      │    │ level2-app      │    │ shared-monitoring│
│                 │    │                 │    │                 │
│ Instance:       │    │ Instance:       │    │ Instance:       │
│ instance-xxx    │    │ instance-yyy    │    │ instance-zzz    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   MongoDB       │
                    │   Database      │
                    │                 │
                    │ Level 1/2:      │
                    │ Isolated DBs    │
                    │                 │
                    │ Level 3:        │
                    │ Shared DB       │
                    └─────────────────┘
```

## 🔧 Monitoring Levels

### **Level 1/2: Instance-Specific Monitoring**

**Use Case**: Port/pod isolation, development environments, single-instance applications

**Characteristics**:
- ✅ Each instance has its own database
- ✅ Logs are isolated per application/port
- ✅ No cross-instance data sharing
- ✅ Perfect for development and testing

**Configuration**:
```javascript
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'my-app',
  instanceIsolation: true, // Force instance isolation
  database: {
    type: 'mongodb',
    url: 'mongodb://localhost:27017',
    database: 'my-app-instance' // Instance-specific database
  }
});
```

**Database Structure**:
```
my-app-instance-abc123  // Instance-specific database
├── logs
├── metrics
├── errors
└── performance
```

### **Level 3: Shared Database Monitoring**

**Use Case**: Production environments, microservices, distributed systems

**Characteristics**:
- ✅ Multiple instances share the same database
- ✅ Cross-instance log aggregation
- ✅ Centralized monitoring dashboard
- ✅ Perfect for production and microservices

**Configuration**:
```javascript
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'my-app',
  instanceIsolation: false, // Allow cross-instance logs
  database: {
    type: 'mongodb',
    url: 'mongodb://localhost:27017',
    database: 'shared-monitoring' // Shared database
  }
});
```

**Database Structure**:
```
shared-monitoring  // Shared database across instances
├── logs (from multiple instances)
├── metrics (aggregated)
├── errors (from multiple instances)
└── performance (aggregated)
```

## 🗄️ Database Sharing Logic

### **Automatic Database Selection**

The system automatically determines the database configuration based on:

1. **Explicit Configuration**: If `database` is provided in options
2. **Monitoring Level**: Level 3 with shared database vs Level 1/2 with isolation
3. **Instance Isolation**: Whether cross-instance logs are allowed

```javascript
getDatabaseConfig() {
  // If database is explicitly configured in options, use it
  if (this.config.database) {
    return {
      type: 'mongodb',
      url: this.config.database.url || process.env.MONGODB_URL,
      database: this.config.database.database || 'sherlock-monitoring'
    };
  }
  
  // Level 3: Use shared database for cross-instance logs
  if (this.level === 'level3' && !this.config.instanceIsolation) {
    return {
      type: 'mongodb',
      url: process.env.MONGODB_URL || 'mongodb://localhost:27017',
      database: process.env.MONITORING_DATABASE || 'sherlock-monitoring'
    };
  }
  
  // Level 1/2 or Level 3 with isolation: Use instance-specific database
  const instanceDb = `${this.config.projectName}-${this.instanceId}`;
  return {
    type: 'mongodb',
    url: process.env.MONGODB_URL || 'mongodb://localhost:27017',
    database: instanceDb
  };
}
```

## 🎯 Use Cases

### **Level 1/2 - Development & Testing**

```javascript
// Development environment - isolated monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'dev-app',
  instanceIsolation: true,
  database: {
    database: 'dev-app-instance'
  }
});
```

**Benefits**:
- ✅ Clean separation of development data
- ✅ No interference between developers
- ✅ Easy debugging and testing
- ✅ Instance-specific logs

### **Level 3 - Production & Microservices**

```javascript
// Production environment - shared monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'prod-app',
  instanceIsolation: false,
  database: {
    database: 'shared-monitoring'
  }
});
```

**Benefits**:
- ✅ Centralized monitoring dashboard
- ✅ Cross-instance log aggregation
- ✅ Distributed system monitoring
- ✅ Production-wide analytics

### **Multi-Instance Applications**

```javascript
// Multiple instances of the same application
// Instance 1
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'my-app',
  instanceIsolation: false,
  database: { database: 'my-app-shared' }
});

// Instance 2 (same database, different instance ID)
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'my-app',
  instanceIsolation: false,
  database: { database: 'my-app-shared' }
});
```

**Result**: Both instances share the same database, showing combined logs.

## 🔧 Configuration Options

### **Environment Variables**

```bash
# MongoDB Connection
MONGODB_URL=mongodb://localhost:27017

# Monitoring Level
MONITORING_LEVEL=level3

# Shared Database Name (for Level 3)
MONITORING_DATABASE=shared-monitoring

# Instance Isolation (true/false)
INSTANCE_ISOLATION=false
```

### **Integration Options**

```javascript
await MonitoringService.integrate(app, {
  // Basic configuration
  basePath: '/monitoring',
  projectName: 'my-app',
  verbose: true,
  
  // Database configuration
  database: {
    type: 'mongodb',
    url: 'mongodb://localhost:27017',
    database: 'my-app-db'
  },
  
  // Instance isolation
  instanceIsolation: false, // true for Level 1/2, false for Level 3
});
```

## 📊 Monitoring Scenarios

### **Scenario 1: Single Application (Level 1/2)**

```javascript
// Single application with isolated monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'single-app',
  instanceIsolation: true
});
```

**Result**: Instance-specific database with isolated logs.

### **Scenario 2: Multiple Applications (Level 1/2)**

```javascript
// App 1
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'app1',
  instanceIsolation: true
});

// App 2
await MonitoringService.integrate(app, {
  basePath: '/logs',
  projectName: 'app2',
  instanceIsolation: true
});
```

**Result**: Separate databases for each application.

### **Scenario 3: Shared Monitoring (Level 3)**

```javascript
// Multiple instances sharing the same database
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'shared-app',
  instanceIsolation: false,
  database: { database: 'shared-monitoring' }
});
```

**Result**: All instances share the same database, showing combined logs.

## 🧪 Testing

### **Test Multi-Level Monitoring**

```bash
# Start the multi-level test server
cd server && node multi-level-test.js

# Run the comprehensive test
node test-multi-level-monitoring.js
```

### **Expected Results**

1. **Level 1/2 (Isolated)**:
   - Instance-specific databases
   - Isolated logs per application
   - No cross-instance data sharing

2. **Level 3 (Shared)**:
   - Shared database across instances
   - Cross-instance log aggregation
   - Centralized monitoring dashboard

## 🔒 Security & Isolation

### **Level 1/2 Security**

- ✅ Complete data isolation
- ✅ Instance-specific databases
- ✅ No cross-instance data access
- ✅ Perfect for multi-tenant environments

### **Level 3 Security**

- ✅ Shared database with proper access controls
- ✅ Cross-instance log aggregation
- ✅ Centralized monitoring with role-based access
- ✅ Production-grade security

## 📈 Performance Considerations

### **Level 1/2 Performance**

- ✅ Lightweight instance-specific databases
- ✅ Fast local queries
- ✅ No network overhead for cross-instance queries
- ✅ Ideal for high-throughput applications

### **Level 3 Performance**

- ✅ Centralized database with proper indexing
- ✅ Aggregated metrics and analytics
- ✅ Cross-instance query optimization
- ✅ Production-grade scalability

## 🚀 Deployment Examples

### **Development Environment**

```javascript
// Development - isolated monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'dev-app',
  instanceIsolation: true
});
```

### **Production Environment**

```javascript
// Production - shared monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'prod-app',
  instanceIsolation: false,
  database: { database: 'prod-monitoring' }
});
```

### **Microservices Architecture**

```javascript
// Service A
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'service-a',
  instanceIsolation: false,
  database: { database: 'microservices-monitoring' }
});

// Service B
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  projectName: 'service-b',
  instanceIsolation: false,
  database: { database: 'microservices-monitoring' }
});
```

---

**🎉 This multi-level monitoring system provides flexible database sharing strategies for different deployment scenarios!** 