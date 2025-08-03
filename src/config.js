// Self-contained Monitoring Configuration
// This file is completely independent and portable

// Environment variable helper
const getEnvVar = (key, defaultValue) => {
  return process.env[key] || defaultValue;
};

// Check if MongoDB is available
const isMongoDBAvailable = () => {
  const mongoUrl = getEnvVar('MONGODB_URL', 'mongodb://localhost:27017/sherlock');
  // Only enable if MongoDB URL is explicitly set and not default
  return mongoUrl && mongoUrl !== 'mongodb://localhost:27017/sherlock';
};

// Monitoring Configuration - Self-contained
// Use a function to ensure environment variables are loaded at runtime
export const getMonitoringConfig = () => ({
  // Basic Settings
  projectName: getEnvVar('MONITORING_PROJECT_NAME', 'sherlock'),
  route: getEnvVar('MONITORING_ROUTE', '/monitoring'),
  verbose: getEnvVar('MONITORING_VERBOSE', 'true').toLowerCase() === 'true',
  redisPrefix: getEnvVar('MONITORING_REDIS_PREFIX', 'sherlock'),
  
  // Database Settings - Disable if MongoDB not available
  mongodbUrl: isMongoDBAvailable() ? getEnvVar('MONGODB_URL', 'mongodb://localhost:27017/sherlock') : null,
  dbName: getEnvVar('MONITORING_DB_NAME', getEnvVar('MAIN_DB_NAME', 'sherlock')),
  
  // Performance Settings
  memoryLogs: parseInt(getEnvVar('MONITORING_MEMORY_LOGS', '5000')),
  archiveLogs: parseInt(getEnvVar('MONITORING_ARCHIVE_LOGS', '100000')),
  flushInterval: parseInt(getEnvVar('MONITORING_FLUSH_INTERVAL', '15000')),
  sampling: getEnvVar('MONITORING_SAMPLING', 'true') === 'true',
  sampleRate: parseFloat(getEnvVar('MONITORING_SAMPLE_RATE', '0.3')),
  compression: getEnvVar('MONITORING_COMPRESSION', 'true') !== 'false',
  
  // Storage Settings
  persistenceDir: getEnvVar('MONITORING_DIR', './logs/monitoring'),
  logLevel: getEnvVar('MONITORING_LOG_LEVEL', 'info'),
  
  // Build Settings
  autoBuild: getEnvVar('MONITORING_AUTO_BUILD', 'true') !== 'false',
  buildPath: getEnvVar('MONITORING_BUILD_PATH', './react-dashboard/build'),
  forceBuild: getEnvVar('FORCE_MONITORING_BUILD', 'false') === 'true',
  
  // Security Settings
  enableAuth: getEnvVar('MONITORING_ENABLE_AUTH', 'false') === 'true',
  adminUsername: getEnvVar('MONITORING_ADMIN_USERNAME', 'admin'),
  adminPassword: getEnvVar('MONITORING_ADMIN_PASSWORD', 'admin'),
  
  // Cluster Settings
  clusterName: getEnvVar('MONITORING_CLUSTER_NAME', `${getEnvVar('MONITORING_PROJECT_NAME', 'sherlock')}-cluster`),
  level: getEnvVar('MONITORING_LEVEL', null), // Force specific level
  instanceId: getEnvVar('INSTANCE_ID', null), // Custom instance ID
  
  // Shared Settings
  redisUrl: getEnvVar('REDIS_URL', getEnvVar('REDIS_CONNECTION_STRING', null))
});

// Database configuration for monitoring
export const MONITORING_DB_CONFIG = {
  url: getMonitoringConfig().mongodbUrl,
  database: getMonitoringConfig().dbName,
  redisUrl: getMonitoringConfig().redisUrl
}; 