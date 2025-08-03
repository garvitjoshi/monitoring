# 🚀 Enhanced Development Workflow

This enhanced development workflow provides seamless development experience for both `sherlock-BE` and the `monitoring` package with automatic rebuilding, linking, and hot-reloading.

## 📁 Project Structure

```
sherlock/
├── sherlock-BE/           # Your main application
│   ├── index.js
│   ├── package.json
│   └── ...
└── monitoring/            # Monitoring package
    ├── src/              # Backend code
    ├── frontend/         # React dashboard
    ├── scripts/          # Development scripts
    └── package.json
```

## 🎯 Quick Start

### 1. Initial Setup

```bash
# In monitoring directory
npm run setup:dev

# In sherlock-BE directory (if it exists)
node ../monitoring/scripts/setup-sherlock-be.js
```

### 2. Start Enhanced Development

```bash
# In monitoring directory
npm run dev:enhanced
```

This will:
- ✅ Auto-rebuild monitoring backend on changes
- ✅ Auto-link the package globally
- ✅ Start React dev server with hot-reloading
- ✅ Start sherlock-BE development server (if exists)
- ✅ Watch all files for changes

## 🛠️ Available Commands

### Enhanced Development (Recommended)
```bash
npm run dev:enhanced    # Full workflow with all features
```

### Individual Workflows
```bash
npm run dev:workflow    # Backend-only workflow
npm run dev:frontend    # Frontend-only development
npm run dev:backend     # Backend-only development
```

### Manual Builds
```bash
npm run build:all       # Build everything
npm run build:backend   # Build backend only
npm run build:frontend  # Build frontend only
```

### Package Management
```bash
npm run link           # Build and link package
npm run unlink         # Unlink package
npm run dev:quick      # Quick build and link
```

## 🔄 How It Works

### File Watching
The enhanced workflow watches for changes in:

1. **Backend Files** (`monitoring/src/`)
   - `.js` and `.ts` files
   - Auto-rebuilds and re-links package
   - Changes available immediately in sherlock-BE

2. **Frontend Files** (`monitoring/frontend/react-dashboard/src/`)
   - `.js`, `.jsx`, and `.css` files
   - React dev server handles hot-reloading
   - Changes appear instantly in browser

3. **Sherlock-BE Files** (if exists)
   - Watches for changes in sherlock-BE
   - Auto-restarts sherlock-BE development server

### Auto-Linking
- When backend files change, the package is automatically rebuilt and linked
- sherlock-BE immediately gets the updated monitoring package
- No manual `npm link` required

### Hot-Reloading
- React dev server provides instant updates for frontend changes
- Backend changes are immediately available through auto-linking
- No need to restart servers manually

## 🌐 Access Points

### Development URLs
- **Sherlock-BE**: `http://localhost:3000` (or your configured port)
- **React Dashboard**: `http://localhost:3000` (if using enhanced workflow)
- **Monitoring API**: `http://localhost:3000/monitoring`

### API Endpoints
- **Health Check**: `GET /monitoring/health`
- **Metrics**: `GET /monitoring/metrics`
- **Logs**: `GET /monitoring/logs`
- **Instances**: `GET /monitoring/instances`

## 📝 Development Workflow

### 1. Backend Development
```bash
# Make changes to monitoring/src/
# Changes auto-rebuild and auto-link
# Available immediately in sherlock-BE
```

### 2. Frontend Development
```bash
# Make changes to monitoring/frontend/react-dashboard/src/
# Changes appear instantly in browser
# Hot-reloading handles updates
```

### 3. Sherlock-BE Integration
```javascript
// In sherlock-BE/index.js
import { monitoringService } from '@sherlock/monitoring';

const app = express();

// Integrate monitoring
app.use('/monitoring', monitoringService.getMiddleware());
```

## 🔧 Configuration

### Environment Variables
```bash
# Monitoring configuration
MONITORING_LEVEL=level3          # level1, level2, level3
MONITORING_INSTANCE_ID=my-app    # Unique instance identifier
MONITORING_PROJECT_NAME=sherlock # Project name
MONITORING_VERBOSE=true          # Enable verbose logging
```

### Sherlock-BE Integration
```javascript
// Example sherlock-BE integration
import { monitoringService } from '@sherlock/monitoring';

const app = express();

// Basic integration
app.use('/monitoring', monitoringService.getMiddleware());

// Advanced integration with options
app.use('/monitoring', monitoringService.getMiddleware({
  level: 'level3',
  instanceId: 'sherlock-api-1',
  projectName: 'sherlock',
  verbose: true
}));
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Package Not Linked
```bash
# Check if package is linked
npm ls -g --depth=0 | grep monitoring

# Manual link
npm run link
```

#### 2. Build Failures
```bash
# Clean and rebuild
npm run clean
npm run build:all
```

#### 3. Port Conflicts
```bash
# Check what's using port 3000
lsof -i :3000

# Kill conflicting processes
kill -9 <PID>
```

#### 4. File Watching Issues
```bash
# Restart the workflow
Ctrl+C
npm run dev:enhanced
```

### Debug Mode
```bash
# Enable verbose logging
MONITORING_VERBOSE=true npm run dev:enhanced
```

## 📊 Monitoring Features

### Real-Time Dashboard
- **Metrics Visualization**: Charts and graphs for performance data
- **Log Streaming**: Real-time log viewing with filtering
- **Instance Management**: Track multiple server instances
- **Health Monitoring**: System health and status indicators

### Performance Metrics
- **Request/Response Times**: Average, min, max response times
- **Error Rates**: Error percentage and tracking
- **Memory Usage**: Heap usage and limits
- **Throughput**: Requests per second

### Log Management
- **Structured Logging**: JSON format with metadata
- **Log Filtering**: By level, method, status, instance
- **Log Export**: JSON, CSV, and other formats
- **Real-Time Streaming**: SSE for live log updates

## 🎉 Benefits

### For Developers
- ✅ **Zero Manual Builds**: Everything auto-rebuilds
- ✅ **Instant Updates**: Changes appear immediately
- ✅ **Hot-Reloading**: Frontend changes update instantly
- ✅ **Auto-Linking**: Backend changes available immediately
- ✅ **Unified Workflow**: One command handles everything

### For Teams
- ✅ **Consistent Environment**: Same setup for all developers
- ✅ **Easy Onboarding**: Simple setup process
- ✅ **Reliable Development**: Fewer manual steps = fewer errors
- ✅ **Fast Iteration**: Quick feedback loop for changes

### For Production
- ✅ **Optimized Builds**: Production-ready builds
- ✅ **Performance Monitoring**: Real-time insights
- ✅ **Error Tracking**: Comprehensive error monitoring
- ✅ **Scalable Architecture**: Enterprise-grade monitoring

## 🚀 Next Steps

1. **Start Development**: `npm run dev:enhanced`
2. **Make Changes**: Edit files in `src/` or `frontend/`
3. **See Updates**: Changes appear automatically
4. **Deploy**: Use `npm run build:all` for production builds

Happy coding! 🎉 