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
   */
  async initialize() {
    try {
      await this.onInitialize();
      this.initialized = true;
      this.emit('initialized');
    } catch (error) {
      console.error(`❌ [Plugin] Failed to initialize ${this.name}:`, error);
      throw error;
    }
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
  async enable() {
    try {
      if (!this.initialized) {
        await this.initialize();
      }
      
      await this.onEnable();
      this.enabled = true;
      this.emit('enabled');
    } catch (error) {
      console.error(`❌ [Plugin] Failed to enable ${this.name}:`, error);
      throw error;
    }
  }

  /**
   * Disable the plugin
   */
  async disable() {
    try {
      await this.onDisable();
      this.enabled = false;
      this.emit('disabled');
    } catch (error) {
      console.error(`❌ [Plugin] Failed to disable ${this.name}:`, error);
      throw error;
    }
  }

  /**
   * Shutdown the plugin
   */
  async shutdown() {
    try {
      await this.onShutdown();
      this.initialized = false;
      this.enabled = false;
      this.emit('shutdown');
    } catch (error) {
      console.error(`❌ [Plugin] Failed to shutdown ${this.name}:`, error);
      throw error;
    }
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
  register(plugin) {
    try {
      if (this.plugins.has(plugin.name)) {
        throw new Error(`Plugin ${plugin.name} is already registered`);
      }
      
      this.plugins.set(plugin.name, plugin);
      this.emit('pluginRegistered', plugin);
    } catch (error) {
      console.error(`❌ [PluginManager] Failed to register plugin ${plugin.name}:`, error);
      throw error;
    }
  }

  /**
   * Unregister a plugin
   */
  unregister(pluginName) {
    try {
      const plugin = this.plugins.get(pluginName);
      if (!plugin) {
        throw new Error(`Plugin ${pluginName} not found`);
      }
      
      this.plugins.delete(pluginName);
      this.emit('pluginUnregistered', plugin);
    } catch (error) {
      console.error(`❌ [PluginManager] Failed to unregister plugin ${pluginName}:`, error);
      throw error;
    }
  }

  /**
   * Initialize all plugins
   */
  async initializeAll() {
    try {
      for (const [name, plugin] of this.plugins) {
        try {
          await plugin.initialize();
        } catch (error) {
          console.error(`❌ [PluginManager] Failed to initialize plugin ${name}:`, error);
        }
      }
    } catch (error) {
      console.error('❌ [PluginManager] Failed to initialize plugins:', error);
      throw error;
    }
  }

  /**
   * Shutdown all plugins
   */
  async shutdownAll() {
    try {
      for (const [name, plugin] of this.plugins) {
        try {
          await plugin.shutdown();
        } catch (error) {
          console.error(`❌ [PluginManager] Failed to shutdown plugin ${name}:`, error);
        }
      }
    } catch (error) {
      console.error('❌ [PluginManager] Failed to shutdown plugins:', error);
      throw error;
    }
  }
} 