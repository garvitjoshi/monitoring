# @sherlock/monitoring

Enterprise-grade monitoring service for Express.js applications with real-time dashboard and intelligent configuration detection.

## 🚀 Features

- **Smart Configuration Detection**: Automatically detects and configures the best monitoring setup for your environment
- **Real-time Dashboard**: Beautiful React-based dashboard for monitoring your application
- **Multiple Storage Levels**: 
  - Level 1: In-memory (lightweight)
  - Level 2: File persistence (survives restarts)
  - Level 3: Enterprise (MongoDB + Redis)
- **Request Logging**: Captures all HTTP requests with performance metrics
- **Error Tracking**: Comprehensive error logging with stack traces
- **Health Checks**: Built-in health monitoring endpoints
- **Performance Metrics**: Response times, throughput, and resource usage
- **Distributed Monitoring**: Support for multi-instance deployments

## 📦 Installation

```bash
npm install @sherlock/monitoring
```

## 🎯 Quick Start

### Basic Integration

```javascript
import express from 'express';
import { MonitoringService } from '@sherlock/monitoring';

const app = express();

// Integrate monitoring
await MonitoringService.integrate(app, {
  basePath: '/monitoring'
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
  console.log('Dashboard available at: http://localhost:3000/monitoring');
});
```

### Advanced Configuration

```javascript
import express from 'express';
import { MonitoringService } from '@sherlock/monitoring';

const app = express();

// Advanced configuration
await MonitoringService.integrate(app, {
  basePath: '/admin/monitoring',
  projectName: 'my-awesome-app',
  verbose: true,
  adminAuth: {
    username: 'admin',
    password: 'secure-password'
  }
});

app.listen(3000);
```

## 🔧 Configuration Levels

### Level 1: In-Memory (Default)
Perfect for development and simple applications.

```javascript
// No configuration needed - works out of the box
await MonitoringService.integrate(app);
```

### Level 2: File Persistence
Great for production applications that need log persistence.

```bash
# Ensure logs directory is writable
mkdir -p logs/monitoring
```

```javascript
// Automatically detected if file system is writable
await MonitoringService.integrate(app);
```

### Level 3: Enterprise (MongoDB + Redis)
For large-scale applications with distributed monitoring.

```bash
# Set environment variables
export MONITORING_MONGODB_URI="mongodb://localhost:27017/monitoring"
export MONITORING_REDIS_URL="redis://localhost:6379"
```

```javascript
// Automatically detected when MongoDB and Redis are available
await MonitoringService.integrate(app);
```

## 📊 Dashboard Features

- **Real-time Logs**: Live streaming of application logs
- **Request Analytics**: HTTP request statistics and trends
- **Error Tracking**: Error frequency and stack trace analysis
- **Performance Metrics**: Response times and throughput graphs
- **System Health**: Server resource usage and health status
- **Search & Filter**: Advanced log search and filtering capabilities

## 🔌 API Endpoints

### Health Check
```
GET /monitoring/health
```

### Metrics
```
GET /monitoring/api/metrics
```

### Logs
```
GET /monitoring/api/logs
GET /monitoring/api/logs?level=error&limit=100
```

### System Status
```
GET /monitoring/api/status
```

## 🛠️ Advanced Usage

### Custom Logging

```javascript
import { MonitoringService } from '@sherlock/monitoring';

const monitoring = await MonitoringService.integrate(app);

// Log custom events
monitoring.log('info', { message: 'User logged in', userId: 123 });
monitoring.log('error', { error: 'Database connection failed', retryCount: 3 });
```

### Error Handling

```javascript
import { withErrorHandling } from '@sherlock/monitoring';

const riskyFunction = withErrorHandling(async () => {
  // Your code here
  throw new Error('Something went wrong');
});

// Errors are automatically logged to monitoring
await riskyFunction();
```

### Custom Middleware

```javascript
import { monitoringMiddleware } from '@sherlock/monitoring';

// Use monitoring middleware directly
app.use(monitoringMiddleware(logStore, cluster));
```

## 🔒 Security

### Authentication
Enable basic authentication for the dashboard:

```javascript
await MonitoringService.integrate(app, {
  adminAuth: {
    username: 'admin',
    password: 'your-secure-password'
  }
});
```

### Environment Variables

```bash
# MongoDB connection (for Level 3)
MONITORING_MONGODB_URI=mongodb://localhost:27017/monitoring

# Redis connection (for Level 3)
MONITORING_REDIS_URL=redis://localhost:6379

# Custom configuration
MONITORING_PROJECT_NAME=my-app
MONITORING_ROUTE=/admin/monitoring
MONITORING_VERBOSE=true
```

## 🏗️ Development

### Local Development

```bash
# Clone the repository
git clone https://github.com/your-org/sherlock-monitoring.git
cd sherlock-monitoring

# Install dependencies
npm install

# Start development servers
npm run dev
```

### Building

```bash
# Build for production
npm run build

# Build frontend only
npm run build:frontend

# Build backend only
npm run build:backend
```

## 📈 Performance

- **Lightweight**: Minimal overhead in production
- **Smart Sampling**: Automatic log sampling for high-traffic applications
- **Efficient Storage**: Optimized log storage and retrieval
- **Memory Management**: Automatic cleanup of old logs
- **Compression**: Built-in log compression for storage efficiency

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [GitHub Wiki](https://github.com/your-org/sherlock-monitoring/wiki)
- **Issues**: [GitHub Issues](https://github.com/your-org/sherlock-monitoring/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/sherlock-monitoring/discussions)

## 🔄 Changelog

### v1.0.0
- Initial release
- Smart configuration detection
- Real-time dashboard
- Multiple storage levels
- Enterprise features

---

Made with ❤️ by the Sherlock Team 