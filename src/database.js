/**
 * Mongoose-based database configuration for monitoring system
 * This makes the monitoring system use Mongoose instead of native MongoDB driver
 */

import mongoose from 'mongoose';
import { getMonitoringConfig } from './config.js';

/**
 * Mongoose connection for monitoring
 */
class MonitoringDatabase {
  constructor() {
    this.connection = null;
    this.isConnected = false;
    this.connectionString = getMonitoringConfig().mongodbUrl;
    this.databaseName = getMonitoringConfig().dbName;
  }

  /**
   * Set an existing Mongoose connection
   */
  setConnection(existingConnection) {
    console.log('🔍 [Database] setConnection called with:', {
      hasConnection: !!existingConnection,
      hasConnectionProperty: !!(existingConnection && existingConnection.connection),
      connectionType: existingConnection ? typeof existingConnection : 'undefined',
      connectionKeys: existingConnection ? Object.keys(existingConnection) : []
    });
    
    // Handle both old and new Mongoose connection structures
    if (existingConnection) {
      // New Mongoose structure: connection is the connection itself
      if (existingConnection.connection && existingConnection.connection.db) {
        this.connection = existingConnection;
        this.isConnected = true;
        console.log('✅ Using existing Mongoose connection for monitoring (new structure)');
        return true;
      }
      // Direct connection object
      else if (existingConnection.db) {
        this.connection = existingConnection;
        this.isConnected = true;
        console.log('✅ Using existing Mongoose connection for monitoring (direct)');
        return true;
      }
    }
    
    console.log('❌ [Database] setConnection failed - invalid connection object');
    return false;
  }

  /**
   * Connect to MongoDB using Mongoose
   */
  async connect() {
    try {
      if (!this.connectionString) {
        console.log('🍃 No MongoDB URL provided, skipping database connection');
        return false;
      }

      console.log('🍃 Connecting to MongoDB using Mongoose...');
      
      // Parse connection string to get database name
      let dbName = this.databaseName;
      if (this.connectionString.includes('/')) {
        const urlParts = this.connectionString.split('/');
        const lastPart = urlParts[urlParts.length - 1];
        if (lastPart && !lastPart.includes('?')) {
          dbName = lastPart;
        }
      }

      // Connect using Mongoose
      this.connection = await mongoose.connect(this.connectionString, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        minPoolSize: 2,
        maxIdleTimeMS: 30000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      this.isConnected = true;
      
      console.log('✅ MongoDB connected successfully via Mongoose');
      console.log(`🔗 Database: ${dbName}`);
      console.log(`🌐 Host: ${this.connection.connection.host}`);
      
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
      if (this.connection) {
        await mongoose.disconnect();
        this.isConnected = false;
        this.connection = null;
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
      host: this.connection?.connection?.host || 'unknown',
      port: this.connection?.connection?.port || 'unknown'
    };
  }

  /**
   * Get database instance for use in other parts of monitoring
   */
  getDatabase() {
    return this.connection?.connection?.db;
  }

  /**
   * Get client instance (Mongoose connection)
   */
  getClient() {
    return this.connection?.connection?.db;
  }

  /**
   * Get Mongoose connection
   */
  getConnection() {
    return this.connection;
  }

  /**
   * Check if database is available
   */
  isAvailable() {
    return this.isConnected && this.connection !== null;
  }

  /**
   * Get collection
   */
  getCollection(collectionName) {
    if (!this.connection?.connection?.db) {
      throw new Error('Database not connected');
    }
    return this.connection.connection.db.collection(collectionName);
  }
}

// Create singleton instance
const monitoringDatabase = new MonitoringDatabase();

export default monitoringDatabase; 