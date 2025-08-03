/**
 * Self-contained database configuration for monitoring system
 * This makes the monitoring system completely independent
 */

import { MongoClient } from 'mongodb';
import { getMonitoringConfig } from './config.js';

/**
 * MongoDB connection for monitoring using native driver
 */
class MonitoringDatabase {
  constructor() {
    this.client = null;
    this.db = null;
    this.isConnected = false;
    this.connectionString = getMonitoringConfig().mongodbUrl;
    this.databaseName = getMonitoringConfig().dbName;
  }

  /**
   * Connect to MongoDB for monitoring
   */
  async connect() {
    try {
      if (!this.connectionString) {
        console.log('🍃 No MongoDB URL provided, skipping database connection');
        return false;
      }

      console.log('🍃 Connecting to MongoDB for monitoring...');
      
      // Parse connection string to get database name
      let dbName = this.databaseName;
      if (this.connectionString.includes('/')) {
        const urlParts = this.connectionString.split('/');
        const lastPart = urlParts[urlParts.length - 1];
        if (lastPart && !lastPart.includes('?')) {
          dbName = lastPart;
        }
      }

      // Create MongoDB client with connection pooling
      this.client = new MongoClient(this.connectionString, {
        maxPoolSize: 10,
        minPoolSize: 2,
        maxIdleTimeMS: 30000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      // Connect to database
      await this.client.connect();
      this.db = this.client.db(dbName);
      this.isConnected = true;
      
      console.log('✅ MongoDB connected successfully');
      console.log(`🔗 Database: ${dbName}`);
      console.log(`🌐 Host: ${this.client.topology?.s?.options?.hosts?.[0] || 'unknown'}`);
      
      return true;
      
    } catch (error) {
      console.warn('⚠️ MongoDB connection failed:', error.message);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect() {
    try {
      if (this.client) {
        await this.client.close();
        this.isConnected = false;
        this.db = null;
        console.log('✅ MongoDB disconnected');
      }
    } catch (error) {
      console.warn('⚠️ Error disconnecting from MongoDB:', error.message);
    }
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      database: this.databaseName,
      host: this.client?.topology?.s?.options?.hosts?.[0] || 'unknown',
      port: this.client?.topology?.s?.options?.port || 'unknown'
    };
  }

  /**
   * Get database instance for use in other parts of monitoring
   */
  getDatabase() {
    return this.db;
  }

  /**
   * Get client instance
   */
  getClient() {
    return this.client;
  }

  /**
   * Check if database is available
   */
  isAvailable() {
    return this.isConnected && this.db !== null;
  }

  /**
   * Get collection
   */
  getCollection(collectionName) {
    if (!this.db) {
      throw new Error('Database not connected');
    }
    return this.db.collection(collectionName);
  }
}

// Create singleton instance
const monitoringDatabase = new MonitoringDatabase();

export default monitoringDatabase; 