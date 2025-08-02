# NPM Link Guide - Local Development & Debugging

## 🎯 **Overview**

This guide shows you how to use `npm link` to develop and debug the monitoring package locally across different projects.

## 📦 **Step 1: Prepare the Monitoring Package**

### 1.1 Build the Package
```bash
cd monitoring
npm run build
```

### 1.2 Create NPM Link
```bash
# In the monitoring directory
npm link
```

This creates a global symlink to your monitoring package.

## 🔗 **Step 2: Use in Your Project**

### 2.1 Link to Your Project
```bash
# In your project directory
npm link @sherlock/monitoring
```

### 2.2 Import and Use
```javascript
// In your project
import { MonitoringService } from '@sherlock/monitoring';

const app = express();

// Integrate monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring'
});
```

## 🛠️ **Step 3: Development Workflow**

### 3.1 Real-time Development
```bash
# Terminal 1: Watch and rebuild monitoring package
cd monitoring
npm run dev:backend

# Terminal 2: Your project
cd your-project
npm run dev
```

### 3.2 Debugging Setup
```javascript
// In your project, add debugging
import { MonitoringService } from '@sherlock/monitoring';

// Add debug logging
console.log('🔍 Monitoring package loaded');

const monitoring = await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  verbose: true // Enable verbose logging
});

console.log('✅ Monitoring integrated successfully');
```

## 🔍 **Step 4: Debugging Techniques**

### 4.1 Source Maps
The package includes source maps for debugging:

```javascript
// In your project's package.json
{
  "scripts": {
    "dev": "NODE_ENV=development node --inspect your-app.js"
  }
}
```

### 4.2 Debug Logging
Enable debug logging in the monitoring package:

```javascript
// In your project
await MonitoringService.integrate(app, {
  basePath: '/monitoring',
  verbose: true,
  debug: true
});
```

### 4.3 Breakpoints
Set breakpoints in the monitoring package:

```javascript
// In monitoring/src/index.js
debugger; // Add breakpoints here

class MonitoringService {
  async initialize() {
    debugger; // Breakpoint for initialization
    // ... rest of the code
  }
}
```

## 📊 **Step 5: Testing Different Configurations**

### 5.1 Basic Configuration
```javascript
// Level 1: In-memory (default)
await MonitoringService.integrate(app);
```

### 5.2 File Persistence
```javascript
// Level 2: File persistence
await MonitoringService.integrate(app, {
  basePath: '/admin/monitoring'
});
```

### 5.3 Enterprise Configuration
```javascript
// Level 3: Enterprise (MongoDB + Redis)
process.env.MONITORING_MONGODB_URI = 'mongodb://localhost:27017/monitoring';
process.env.MONITORING_REDIS_URL = 'redis://localhost:6379';

await MonitoringService.integrate(app, {
  basePath: '/admin/monitoring',
  adminAuth: { username: 'admin', password: 'secure' }
});
```

## 🧪 **Step 6: Testing Scenarios**

### 6.1 Test Basic Integration
```javascript
// test-basic.js
import express from 'express';
import { MonitoringService } from '@sherlock/monitoring';

const app = express();

app.get('/', (req, res) => {
  res.json({ message: 'Hello World!' });
});

await MonitoringService.integrate(app);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log('Dashboard: http://localhost:3000/monitoring');
});
```

### 6.2 Test Error Handling
```javascript
// test-errors.js
app.get('/error', (req, res) => {
  throw new Error('Test error for monitoring');
});

app.get('/timeout', async (req, res) => {
  await new Promise(resolve => setTimeout(resolve, 5000));
  res.json({ message: 'Delayed response' });
});
```

### 6.3 Test High Traffic
```javascript
// test-load.js
import axios from 'axios';

// Generate load
for (let i = 0; i < 100; i++) {
  axios.get('http://localhost:3000/');
  axios.get('http://localhost:3000/error');
}
```

## 🔧 **Step 7: Development Commands**

### 7.1 Monitoring Package Commands
```bash
# Build for development
npm run build:backend

# Watch for changes
npm run dev:backend

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

### 7.2 Your Project Commands
```bash
# Start your project with debugging
npm run dev

# Start with monitoring debug
NODE_ENV=development DEBUG=monitoring:* npm run dev
```

## 🐛 **Step 8: Common Issues & Solutions**

### 8.1 Link Not Working
```bash
# Check if link exists
npm ls -g --depth=0 | grep monitoring

# Recreate link
npm unlink @sherlock/monitoring
npm link
```

### 8.2 Build Issues
```bash
# Clean and rebuild
cd monitoring
npm run clean
npm run build
```

### 8.3 Import Issues
```javascript
// Make sure you're using the correct import
import { MonitoringService } from '@sherlock/monitoring';
// NOT: import MonitoringService from '@sherlock/monitoring';
```

### 8.4 Dashboard Not Loading
```bash
# Build frontend
cd monitoring/frontend/react-dashboard
npm run build
```

## 📈 **Step 9: Performance Monitoring**

### 9.1 Memory Usage
```javascript
// Check memory usage in dashboard
// Visit: http://localhost:3000/monitoring
// Look for memory metrics
```

### 9.2 Response Times
```javascript
// Monitor response times
// Dashboard shows average, p95, p99 response times
```

### 9.3 Error Rates
```javascript
// Monitor error rates
// Dashboard shows error frequency and types
```

## 🚀 **Step 10: Production Testing**

### 10.1 Test Production Build
```bash
# Build for production
cd monitoring
npm run build

# Test in production mode
NODE_ENV=production node your-app.js
```

### 10.2 Performance Testing
```bash
# Use artillery for load testing
npm install -g artillery
artillery quick --count 100 --num 10 http://localhost:3000/
```

## 📋 **Step 11: Checklist**

- [ ] Monitoring package built successfully
- [ ] NPM link created
- [ ] Package linked in your project
- [ ] Basic integration working
- [ ] Dashboard accessible
- [ ] Logs being captured
- [ ] Error handling working
- [ ] Performance metrics visible
- [ ] Real-time updates working
- [ ] Production build tested

## 🎉 **Benefits of NPM Link**

1. **Real-time Development**: Changes in monitoring package immediately reflect in your project
2. **Easy Debugging**: Set breakpoints and debug the monitoring code directly
3. **No Publishing**: Test changes without publishing to NPM
4. **Version Control**: Use git to track changes in both projects
5. **Isolated Testing**: Test the package in different project contexts

## 🔄 **Workflow Summary**

1. **Development**: Make changes in `monitoring/` directory
2. **Build**: Run `npm run build` to compile changes
3. **Test**: Changes automatically available in your linked project
4. **Debug**: Use browser dev tools or Node.js debugger
5. **Iterate**: Repeat the cycle for rapid development

This setup allows you to develop and debug the monitoring package in real-time across multiple projects! 