import express from 'express';
import { MonitoringService } from '../src/index.js';

const app = express();

// Set environment variables for enterprise monitoring
process.env.MONITORING_MONGODB_URI = 'mongodb://localhost:27017/monitoring';
process.env.MONITORING_REDIS_URL = 'redis://localhost:6379';
process.env.MONITORING_PROJECT_NAME = 'enterprise-app';

// Basic middleware
app.use(express.json());

// Sample API routes
app.get('/api/products', (req, res) => {
  res.json([
    { id: 1, name: 'Product A', price: 100 },
    { id: 2, name: 'Product B', price: 200 }
  ]);
});

app.post('/api/orders', (req, res) => {
  const { productId, quantity } = req.body;
  res.json({
    orderId: Date.now(),
    productId,
    quantity,
    total: quantity * 100
  });
});

// Simulate some load
app.get('/api/load-test', async (req, res) => {
  const delay = Math.random() * 1000;
  await new Promise(resolve => setTimeout(resolve, delay));
  res.json({ delay });
});

// Error simulation
app.get('/api/error/:type', (req, res) => {
  const { type } = req.params;
  
  switch (type) {
    case 'timeout':
      setTimeout(() => {
        res.json({ message: 'This should timeout' });
      }, 10000);
      break;
    case 'server-error':
      res.status(500).json({ error: 'Internal server error' });
      break;
    case 'not-found':
      res.status(404).json({ error: 'Resource not found' });
      break;
    default:
      throw new Error(`Unknown error type: ${type}`);
  }
});

// Integrate enterprise monitoring
async function startEnterpriseServer() {
  try {
    const monitoring = await MonitoringService.integrate(app, {
      basePath: '/admin/monitoring',
      projectName: 'enterprise-app',
      verbose: true,
      adminAuth: {
        username: 'admin',
        password: 'enterprise-secure-2024'
      }
    });

    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`🏢 Enterprise server running on port ${port}`);
      console.log(`📊 Dashboard: http://localhost:${port}/admin/monitoring`);
      console.log(`🩺 Health: http://localhost:${port}/admin/monitoring/health`);
      console.log(`📈 Metrics: http://localhost:${port}/admin/monitoring/api/metrics`);
      
      // Log some custom events
      monitoring.log('info', { 
        message: 'Enterprise server started',
        features: ['mongodb', 'redis', 'distributed']
      });
    });

  } catch (error) {
    console.error('Failed to start enterprise server:', error);
    process.exit(1);
  }
}

startEnterpriseServer(); 