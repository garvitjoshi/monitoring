import express from 'express';
import { MonitoringService } from '../src/index.js';

const app = express();

// Basic middleware
app.use(express.json());

// Sample routes
app.get('/', (req, res) => {
  res.json({ message: 'Hello World!' });
});

app.get('/api/users', (req, res) => {
  res.json([
    { id: 1, name: 'John Doe' },
    { id: 2, name: 'Jane Smith' }
  ]);
});

app.post('/api/users', (req, res) => {
  const { name } = req.body;
  res.json({ id: 3, name });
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
      projectName: 'example-app',
      verbose: true
    });

    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
      console.log(`📊 Dashboard: http://localhost:${port}/monitoring`);
      console.log(`🩺 Health: http://localhost:${port}/monitoring/health`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer(); 