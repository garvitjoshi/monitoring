#!/usr/bin/env node

/**
 * Minimal test without routes to isolate the issue
 */

import express from 'express';

async function minimalTest() {
  console.log('🧪 Minimal test...');
  
  try {
    const app = express();
    
    // Basic route
    app.get('/', (req, res) => {
      res.json({ message: 'Hello!' });
    });
    
    // Health check
    app.get('/health', (req, res) => {
      res.json({ status: 'healthy' });
    });
    
    console.log('✅ Basic Express app created');
    
    // Start server
    const PORT = 3003;
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(`🔗 Test endpoints:`);
      console.log(`   - http://localhost:${PORT}/`);
      console.log(`   - http://localhost:${PORT}/health`);
      
      // Test a request after 2 seconds
      setTimeout(async () => {
        try {
          const response = await fetch(`http://localhost:${PORT}/health`);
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

minimalTest(); 