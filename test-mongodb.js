#!/usr/bin/env node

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
