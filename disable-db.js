#!/usr/bin/env node

/**
 * Temporary script to disable MongoDB database storage
 * This will stop the infinite MongoDB connection error loop
 */

import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'src', 'config.js');

console.log('🔧 Disabling MongoDB database storage...');

try {
  // Read the current config
  let configContent = fs.readFileSync(configPath, 'utf8');
  
  // Replace MongoDB URL with null to disable database storage
  configContent = configContent.replace(
    /mongodbUrl: getEnvVar\('MONGODB_URL', 'mongodb:\/\/localhost:27017\/sherlock'\)/,
    "mongodbUrl: null // Temporarily disabled to prevent connection errors"
  );
  
  // Write the modified config
  fs.writeFileSync(configPath, configContent);
  
  console.log('✅ MongoDB database storage disabled');
  console.log('📝 Modified:', configPath);
  console.log('');
  console.log('🔄 Restart your monitoring service to apply changes');
  console.log('');
  console.log('💡 To re-enable database storage later, run:');
  console.log('   node enable-db.js');
  
} catch (error) {
  console.error('❌ Failed to disable database storage:', error.message);
  console.log('');
  console.log('🔧 Manual fix:');
  console.log('1. Open src/config.js');
  console.log('2. Change mongodbUrl to: mongodbUrl: null');
  console.log('3. Restart your monitoring service');
} 