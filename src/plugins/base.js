import EventEmitter from 'events';

/**
 * Base Plugin Class
 * 
 * All monitoring plugins should extend this class.
 * Provides lifecycle hooks and common functionality.
 */
export class BasePlugin extends EventEmitter {
  constructor(name, options = {}) {
    super();
    
    this.name = name;
    this.version = options.version || '1.0.0';
    this.enabled = options.enabled ?? true;
    this.config = options.config || {};
    this.logStore = null;
    this.cluster = null;
    
    // Plugin metadata
    this.metadata = {
      name: this.name,
      version: this.version,
      description: options.description || '',
      author: options.author || '',
      homepage: options.homepage || '',
      license: options.license || 'MIT'
    };
  }

  /**
   * Initialize the plugin
   * Called when the plugin is loaded
   */
  async initialize(logStore, cluster = null) {
    this.logStore = logStore;
    this.cluster = cluster;
    
    // Listen for log events
    if (this.logStore) {
      this.logStore.on('newLog', (logEntry) => {
        this.onNewLog(logEntry);
      });
      
      this.logStore.on('logsCleared', () => {
        this.onLogsCleared();
      });
    }
    
    console.log(`🔌 [Plugin] ${this.name} v${this.version} initialized`);
    this.emit('initialized');
  }

  /**
   * Called when a new log entry is added
   * Override this method to implement custom logic
   */
  onNewLog(logEntry) {
    // Override in child classes
  }

  /**
   * Called when logs are cleared
   * Override this method to implement custom logic
   */
  onLogsCleared() {
    // Override in child classes
  }

  /**
   * Get plugin status
   */
  getStatus() {
    return {
      name: this.name,
      version: this.version,
      enabled: this.enabled,
      status: 'active',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Enable the plugin
   */
  enable() {
    this.enabled = true;
    this.emit('enabled');
    console.log(`🔌 [Plugin] ${this.name} enabled`);
  }

  /**
   * Disable the plugin
   */
  disable() {
    this.enabled = false;
    this.emit('disabled');
    console.log(`🔌 [Plugin] ${this.name} disabled`);
  }

  /**
   * Shutdown the plugin
   * Called when the monitoring service is shutting down
   */
  async shutdown() {
    console.log(`🔌 [Plugin] ${this.name} shutting down`);
    this.emit('shutdown');
  }
}

/**
 * Plugin Manager
 * 
 * Manages all plugins and their lifecycle
 */
export class PluginManager extends EventEmitter {
  constructor() {
    super();
    this.plugins = new Map();
    this.logStore = null;
    this.cluster = null;
  }

  /**
   * Register a plugin
   */
  registerPlugin(plugin) {
    if (!(plugin instanceof BasePlugin)) {
      throw new Error('Plugin must extend BasePlugin');
    }

    this.plugins.set(plugin.name, plugin);
    console.log(`🔌 [PluginManager] Registered plugin: ${plugin.name}`);
    
    // Initialize if logStore is available
    if (this.logStore) {
      plugin.initialize(this.logStore, this.cluster);
    }
  }

  /**
   * Unregister a plugin
   */
  unregisterPlugin(pluginName) {
    const plugin = this.plugins.get(pluginName);
    if (plugin) {
      plugin.shutdown();
      this.plugins.delete(pluginName);
      console.log(`🔌 [PluginManager] Unregistered plugin: ${pluginName}`);
    }
  }

  /**
   * Initialize all plugins
   */
  async initialize(logStore, cluster = null) {
    this.logStore = logStore;
    this.cluster = cluster;

    console.log(`🔌 [PluginManager] Initializing ${this.plugins.size} plugins...`);

    for (const [name, plugin] of this.plugins) {
      try {
        await plugin.initialize(logStore, cluster);
      } catch (error) {
        console.error(`❌ [PluginManager] Failed to initialize plugin ${name}:`, error);
      }
    }

    console.log(`🔌 [PluginManager] All plugins initialized`);
  }

  /**
   * Get all plugins
   */
  getPlugins() {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugin by name
   */
  getPlugin(name) {
    return this.plugins.get(name);
  }

  /**
   * Enable a plugin
   */
  enablePlugin(name) {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.enable();
    }
  }

  /**
   * Disable a plugin
   */
  disablePlugin(name) {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.disable();
    }
  }

  /**
   * Get all plugin statuses
   */
  getPluginStatuses() {
    const statuses = {};
    for (const [name, plugin] of this.plugins) {
      statuses[name] = plugin.getStatus();
    }
    return statuses;
  }

  /**
   * Shutdown all plugins
   */
  async shutdown() {
    console.log(`🔌 [PluginManager] Shutting down all plugins...`);
    
    for (const [name, plugin] of this.plugins) {
      try {
        await plugin.shutdown();
      } catch (error) {
        console.error(`❌ [PluginManager] Failed to shutdown plugin ${name}:`, error);
      }
    }
  }
} 