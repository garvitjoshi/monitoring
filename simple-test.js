#!/usr/bin/env node

/**
 * Simple test to isolate the route issue
 */

import express from 'express';
import { MonitoringService } from './dist/index.js';

async function simpleTest() {
  console.log('🧪 Simple test...');
  
  try {
    const app = express();
    
    // Basic route
    app.get('/', (req, res) => {
      res.json({ message: 'Hello!' });
    });
    
    // Test monitoring integration
    console.log('🔧 Integrating monitoring...');
    const monitoring = await MonitoringService.integrate(app, {
      basePath: '/monitoring',
      verbose: true
    });
    
    console.log('✅ Monitoring integrated successfully');
    console.log('📊 Status:', monitoring.getStatus());
    
    // Start server
    const PORT = 3002;
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(`📊 Dashboard: http://localhost:${PORT}/monitoring`);
      
      // Test a request after 2 seconds
      setTimeout(async () => {
        try {
          const response = await fetch(`http://localhost:${PORT}/monitoring/health`);
          const data = await response.json();
          console.log('✅ Health check successful:', data);
        } catch (error) {
          console.error('❌ Health check failed:', error.message);
        }
      }, 2000);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

simpleTest(); 