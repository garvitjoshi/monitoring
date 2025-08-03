#!/usr/bin/env node

/**
 * Script to re-enable MongoDB database storage
 * This will restore the original MongoDB configuration
 */

import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'src', 'config.js');

console.log('🔧 Re-enabling MongoDB database storage...');

try {
  // Read the current config
  let configContent = fs.readFileSync(configPath, 'utf8');
  
  // Restore MongoDB URL configuration
  configContent = configContent.replace(
    /mongodbUrl: null \/\/ Temporarily disabled to prevent connection errors/,
    "mongodbUrl: getEnvVar('MONGODB_URL', 'mongodb://localhost:27017/sherlock')"
  );
  
  // Write the modified config
  fs.writeFileSync(configPath, configContent);
  
  console.log('✅ MongoDB database storage re-enabled');
  console.log('📝 Modified:', configPath);
  console.log('');
  console.log('🔄 Restart your monitoring service to apply changes');
  console.log('');
  console.log('💡 Make sure MongoDB is running and accessible');
  
} catch (error) {
  console.error('❌ Failed to re-enable database storage:', error.message);
  console.log('');
  console.log('🔧 Manual fix:');
  console.log('1. Open src/config.js');
  console.log('2. Change mongodbUrl back to: mongodbUrl: getEnvVar("MONGODB_URL", "mongodb://localhost:27017/sherlock")');
  console.log('3. Restart your monitoring service');
} 