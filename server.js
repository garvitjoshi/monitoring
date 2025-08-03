import express from 'express';
import cors from 'cors';
import { MonitoringService } from './src/index.js';

const app = express();

// CORS middleware to allow frontend requests
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Basic middleware
app.use(express.json());

// Sample routes for testing
app.get('/', (req, res) => {
  res.json({ message: 'Sherlock Monitoring Backend' });
});

app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!' });
});

// Error route for testing
app.get('/error', (req, res) => {
  throw new Error('This is a test error');
});

// Integrate monitoring
async function startServer() {
  try {
    await MonitoringService.integrate(app, {
      basePath: '/monitoring',
      projectName: 'sherlock-monitoring',
      verbose: true
    });

    const port = process.env.PORT || 3001;
    app.listen(port, () => {
      console.log(`🚀 Sherlock Monitoring Backend running on port ${port}`);
      console.log(`📊 Dashboard: http://localhost:${port}/monitoring`);
      console.log(`🩺 Health: http://localhost:${port}/monitoring/health`);
      console.log(`📈 Metrics: http://localhost:${port}/monitoring/metrics`);
      console.log(`📝 Logs: http://localhost:${port}/monitoring/logs`);
    });

  } catch (error) {
    console.error('Failed to start monitoring server:', error);
    process.exit(1);
  }
}

startServer(); 