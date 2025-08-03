#!/usr/bin/env node

/**
 * Script to standardize MongoDB usage in the monitoring system
 * This removes Mongoose dependency and ensures only MongoDB native driver is used
 */

import fs from 'fs';
import path from 'path';

console.log('🔧 Standardizing MongoDB usage...');

try {
  // 1. Remove mongoose from package.json
  const packagePath = path.join(process.cwd(), 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  if (packageJson.dependencies.mongoose) {
    delete packageJson.dependencies.mongoose;
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    console.log('✅ Removed mongoose dependency from package.json');
  }

  // 2. Update config to use MongoDB native driver only
  const configPath = path.join(process.cwd(), 'src', 'config.js');
  let configContent = fs.readFileSync(configPath, 'utf8');
  
  // Update the MongoDB availability check
  configContent = configContent.replace(
    /const isMongoDBAvailable = \(\) => \{[\s\S]*?\};/,
    `const isMongoDBAvailable = () => {
  const mongoUrl = getEnvVar('MONGODB_URL', 'mongodb://localhost:27017/sherlock');
  // Only enable if MongoDB URL is explicitly set and not default
  return mongoUrl && mongoUrl !== 'mongodb://localhost:27017/sherlock';
};`
  );
  
  fs.writeFileSync(configPath, configContent);
  console.log('✅ Updated MongoDB configuration');

  // 3. Create a simple database connection test
  const testPath = path.join(process.cwd(), 'test-mongodb.js');
  const testContent = `#!/usr/bin/env node

/**
 * Simple MongoDB connection test
 */

import { MongoClient } from 'mongodb';
import { getMonitoringConfig } from './src/config.js';

async function testMongoDBConnection() {
  const config = getMonitoringConfig();
  
  if (!config.mongodbUrl) {
    console.log('❌ No MongoDB URL configured');
    console.log('💡 Set MONGODB_URL environment variable to enable database storage');
    return false;
  }

  console.log('🔍 Testing MongoDB connection...');
  console.log('📡 URL:', config.mongodbUrl);
  
  try {
    const client = new MongoClient(config.mongodbUrl, {
      serverSelectionTimeoutMS: 5000,
    });
    
    await client.connect();
    const db = client.db(config.dbName);
    
    console.log('✅ MongoDB connection successful!');
    console.log('🗄️ Database:', config.dbName);
    console.log('🌐 Host:', client.topology?.s?.options?.hosts?.[0] || 'unknown');
    
    await client.close();
    return true;
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.log('');
    console.log('💡 To fix this:');
    console.log('1. Start MongoDB server');
    console.log('2. Set MONGODB_URL environment variable');
    console.log('3. Or run: node disable-db.js to disable database storage');
    return false;
  }
}

testMongoDBConnection();
`;

  fs.writeFileSync(testPath, testContent);
  console.log('✅ Created MongoDB connection test script');

  console.log('');
  console.log('🎉 MongoDB standardization completed!');
  console.log('');
  console.log('📋 Summary of changes:');
  console.log('  ✅ Removed mongoose dependency');
  console.log('  ✅ Updated to use MongoDB native driver only');
  console.log('  ✅ Created connection test script');
  console.log('');
  console.log('🔧 Next steps:');
  console.log('1. Run: npm install (to remove mongoose)');
  console.log('2. Run: node test-mongodb.js (to test connection)');
  console.log('3. Restart your monitoring service');
  console.log('');
  console.log('💡 If MongoDB is not available, run: node disable-db.js');

} catch (error) {
  console.error('❌ Failed to standardize MongoDB:', error.message);
  console.log('');
  console.log('🔧 Manual steps:');
  console.log('1. Remove "mongoose" from package.json dependencies');
  console.log('2. Run: npm install');
  console.log('3. Restart your monitoring service');
} 