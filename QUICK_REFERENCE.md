# Quick Reference - NPM Link Commands

## 🚀 **Available Commands**

### **Build Commands:**
```bash
npm run build          # Build backend only (fast)
npm run build:all      # Build backend + frontend
npm run build:force    # Clean + full rebuild
```

### **NPM Link Commands:**
```bash
npm run link           # Build + create npm link
npm run unlink         # Remove npm link
```

### **Development Commands:**
```bash
npm run dev            # Start both backend and frontend
npm run dev:backend    # Watch backend changes
npm run dev:frontend   # Start React dashboard
```

## 🔗 **Using NPM Link**

### **1. Setup (in monitoring directory):**
```bash
npm run link
```

### **2. Use in your project:**
```bash
cd your-project
npm link @sherlock/monitoring
```

### **3. Import and use:**
```javascript
import { MonitoringService } from '@sherlock/monitoring';

const app = express();
await MonitoringService.integrate(app, {
  basePath: '/monitoring'
});
```

## 📊 **Development Workflow**

### **Option 1: Real-time Development**
```bash
# Terminal 1: Watch monitoring package
npm run dev:backend

# Terminal 2: Your project
cd your-project
npm run dev
```

### **Option 2: Manual Rebuild**
```bash
# When you make changes to monitoring
npm run build
# Changes are automatically available in linked projects
```

## 🎯 **Quick Test**

### **Test the package locally:**
```bash
node simple-test.js
```

### **Test in another project:**
```bash
# Create test project
mkdir test-monitoring
cd test-monitoring
npm init -y
npm install express
npm link @sherlock/monitoring

# Create test file
echo 'import express from "express";
import { MonitoringService } from "@sherlock/monitoring";

const app = express();
await MonitoringService.integrate(app);
app.listen(3000);' > test.js

# Run test
node test.js
```

## ✅ **Status Check**

### **Check if link exists:**
```bash
npm ls -g --depth=0 | grep monitoring
```

### **Check build status:**
```bash
ls -la dist/
```

### **Check package info:**
```bash
npm list @sherlock/monitoring
```

## 🐛 **Troubleshooting**

### **If link not working:**
```bash
npm run unlink
npm run link
```

### **If build fails:**
```bash
npm run clean
npm run build:force
```

### **If package not found:**
```bash
npm run build
npm run link
```

## 📝 **Common Usage Patterns**

### **Basic Integration:**
```javascript
import { MonitoringService } from '@sherlock/monitoring';

await MonitoringService.integrate(app);
```

### **Custom Configuration:**
```javascript
await MonitoringService.integrate(app, {
  basePath: '/admin/monitoring',
  verbose: true
});
```

### **Enterprise Setup:**
```javascript
process.env.MONITORING_MONGODB_URI = 'mongodb://localhost:27017/monitoring';
process.env.MONITORING_REDIS_URL = 'redis://localhost:6379';

await MonitoringService.integrate(app, {
  basePath: '/admin/monitoring',
  adminAuth: { username: 'admin', password: 'secure' }
});
```

## 🎉 **Success Indicators**

- ✅ `npm run build` completes in ~4 seconds
- ✅ `npm run link` shows "up to date"
- ✅ Package appears in global npm list
- ✅ Import works in other projects
- ✅ Dashboard accessible at `/monitoring`

Your monitoring package is now ready for npm link development! 🚀 