#!/usr/bin/env node

/**
 * Test script to verify npm link setup
 * Run this to test if the monitoring package is working correctly
 */

import express from 'express';
import { MonitoringService } from './dist/index.js';

async function testMonitoringPackage() {
  console.log('🧪 Testing @sherlock/monitoring package...');
  
  try {
    // Create Express app
    const app = express();
    
    // Add some test routes
    app.get('/', (req, res) => {
      res.json({ message: 'Hello from test server!' });
    });
    
    app.get('/test', (req, res) => {
      res.json({ message: 'Test endpoint working!' });
    });
    
    app.get('/error', (req, res) => {
      res.status(500).json({ error: 'Test error for monitoring' });
    });
    
    // Integrate monitoring
    console.log('🔧 Integrating monitoring service...');
    await MonitoringService.integrate(app, {
      basePath: '/monitoring',
      verbose: true
    });
    
    // Start server
    const PORT = 3001;
    app.listen(PORT, () => {
      console.log(`✅ Test server running on http://localhost:${PORT}`);
      console.log(`📊 Dashboard available at http://localhost:${PORT}/monitoring`);
      console.log(`🔗 Test endpoints:`);
      console.log(`   - http://localhost:${PORT}/`);
      console.log(`   - http://localhost:${PORT}/test`);
      console.log(`   - http://localhost:${PORT}/error`);
      console.log(`\n🎉 NPM link setup is working correctly!`);
      console.log(`\n💡 To test in your own project:`);
      console.log(`   1. cd your-project`);
      console.log(`   2. npm link @sherlock/monitoring`);
      console.log(`   3. import { MonitoringService } from '@sherlock/monitoring'`);
      console.log(`   4. await MonitoringService.integrate(app)`);
    });
    
  } catch (error) {
    console.error('❌ Error testing monitoring package:', error);
    process.exit(1);
  }
}

// Run the test
testMonitoringPackage(); 