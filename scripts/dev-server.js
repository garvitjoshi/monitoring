#!/usr/bin/env node

/**
 * Enhanced Development Server for Sherlock Monitoring
 * 
 * Features:
 * - Hot reloading for backend (Rollup + Nodemon)
 * - Hot reloading for frontend (React dev server)
 * - Automatic package linking
 * - Real-time build monitoring
 * - Error recovery
 * - Performance metrics
 */

import { spawn, exec } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

// Configuration
const CONFIG = {
  backend: {
    entry: join(rootDir, 'src/index.js'),
    buildDir: join(rootDir, 'dist'),
    watchPatterns: ['src/**/*.js', 'src/**/*.json'],
    rebuildDelay: 1000
  },
  frontend: {
    dir: join(rootDir, 'frontend/react-dashboard'),
    devServer: 'http://localhost:3000'
  },
  package: {
    name: '@sherlock/monitoring',
    linkTarget: join(rootDir, 'dist')
  }
};

class DevServer {
  constructor() {
    this.processes = new Map();
    this.buildQueue = [];
    this.isBuilding = false;
    this.startTime = Date.now();
  }

  /**
   * Start the development server
   */
  async start() {
    console.log('🚀 Starting Sherlock Monitoring Development Server...');
    console.log('📦 Package: @sherlock/monitoring');
    console.log('🔄 Hot reloading enabled for backend and frontend');
    console.log('⏰ Started at:', new Date().toISOString());
    console.log('');

    try {
      // Check prerequisites
      await this.checkPrerequisites();
      
      // Start backend watcher
      await this.startBackendWatcher();
      
      // Start frontend dev server
      await this.startFrontendDevServer();
      
      // Start package linker
      await this.startPackageLinker();
      
      // Start monitoring
      this.startMonitoring();
      
      console.log('✅ Development server started successfully!');
      console.log('📊 Backend: http://localhost:3001/monitoring');
      console.log('🎨 Frontend: http://localhost:3000');
      console.log('📦 Package: npm link @sherlock/monitoring');
      console.log('');
      console.log('💡 Press Ctrl+C to stop all processes');
      
    } catch (error) {
      console.error('❌ Failed to start development server:', error.message);
      process.exit(1);
    }
  }

  /**
   * Check if all prerequisites are met
   */
  async checkPrerequisites() {
    console.log('🔍 Checking prerequisites...');
    
    // Check if frontend dependencies are installed
    const frontendPackageJson = join(CONFIG.frontend.dir, 'package.json');
    if (!fs.existsSync(frontendPackageJson)) {
      throw new Error('Frontend package.json not found');
    }
    
    // Check if backend source exists
    if (!fs.existsSync(CONFIG.backend.entry)) {
      throw new Error('Backend entry point not found');
    }
    
    console.log('✅ Prerequisites check passed');
  }

  /**
   * Start backend watcher with Rollup
   */
  async startBackendWatcher() {
    console.log('🔧 Starting backend watcher...');
    
    const rollupProcess = spawn('npm', ['run', 'watch:backend'], {
      cwd: rootDir,
      stdio: 'pipe',
      shell: true
    });
    
    rollupProcess.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes('created') || output.includes('built')) {
        console.log('📦 Backend built:', new Date().toLocaleTimeString());
        this.queuePackageLink();
      }
    });
    
    rollupProcess.stderr.on('data', (data) => {
      console.error('❌ Backend build error:', data.toString());
    });
    
    rollupProcess.on('error', (error) => {
      console.error('❌ Backend watcher error:', error.message);
    });
    
    this.processes.set('rollup', rollupProcess);
    console.log('✅ Backend watcher started');
  }

  /**
   * Start frontend development server
   */
  async startFrontendDevServer() {
    console.log('🎨 Starting frontend development server...');
    
    const frontendProcess = spawn('npm', ['start'], {
      cwd: CONFIG.frontend.dir,
      stdio: 'pipe',
      shell: true
    });
    
    frontendProcess.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes('Local:')) {
        console.log('✅ Frontend dev server started');
      }
    });
    
    frontendProcess.stderr.on('data', (data) => {
      const output = data.toString();
      if (!output.includes('WDS')) { // Ignore webpack dev server messages
        console.error('❌ Frontend error:', output);
      }
    });
    
    frontendProcess.on('error', (error) => {
      console.error('❌ Frontend dev server error:', error.message);
    });
    
    this.processes.set('frontend', frontendProcess);
  }

  /**
   * Start package linker
   */
  async startPackageLinker() {
    console.log('🔗 Starting package linker...');
    
    // Initial link
    await this.linkPackage();
    
    // Set up periodic linking
    setInterval(() => {
      this.queuePackageLink();
    }, 5000); // Check every 5 seconds
    
    console.log('✅ Package linker started');
  }

  /**
   * Queue package linking
   */
  queuePackageLink() {
    if (this.buildQueue.length === 0) {
      this.buildQueue.push(Date.now());
      this.processBuildQueue();
    }
  }

  /**
   * Process build queue
   */
  async processBuildQueue() {
    if (this.isBuilding || this.buildQueue.length === 0) {
      return;
    }
    
    this.isBuilding = true;
    const buildTime = this.buildQueue.shift();
    
    try {
      await this.linkPackage();
      console.log('🔗 Package linked:', new Date().toLocaleTimeString());
    } catch (error) {
      console.error('❌ Package linking failed:', error.message);
    } finally {
      this.isBuilding = false;
      
      // Process next item in queue
      if (this.buildQueue.length > 0) {
        setTimeout(() => this.processBuildQueue(), 1000);
      }
    }
  }

  /**
   * Link the package
   */
  async linkPackage() {
    return new Promise((resolve, reject) => {
      exec('npm link', { cwd: rootDir }, (error, stdout, stderr) => {
        if (error) {
          reject(error);
        } else {
          resolve(stdout);
        }
      });
    });
  }

  /**
   * Start monitoring and metrics
   */
  startMonitoring() {
    console.log('📊 Starting development monitoring...');
    
    // Monitor process health
    setInterval(() => {
      this.checkProcessHealth();
    }, 30000); // Every 30 seconds
    
    // Monitor build directory
    setInterval(() => {
      this.checkBuildDirectory();
    }, 10000); // Every 10 seconds
  }

  /**
   * Check process health
   */
  checkProcessHealth() {
    for (const [name, process] of this.processes) {
      if (process.exitCode !== null) {
        console.warn(`⚠️ Process ${name} has exited, restarting...`);
        this.restartProcess(name);
      }
    }
  }

  /**
   * Check build directory
   */
  checkBuildDirectory() {
    const buildFiles = fs.readdirSync(CONFIG.backend.buildDir);
    const jsFiles = buildFiles.filter(file => file.endsWith('.js'));
    
    if (jsFiles.length === 0) {
      console.warn('⚠️ No build files found, triggering rebuild...');
      this.triggerRebuild();
    }
  }

  /**
   * Restart a process
   */
  restartProcess(name) {
    const process = this.processes.get(name);
    if (process) {
      process.kill();
      this.processes.delete(name);
      
      if (name === 'rollup') {
        this.startBackendWatcher();
      } else if (name === 'frontend') {
        this.startFrontendDevServer();
      }
    }
  }

  /**
   * Trigger rebuild
   */
  triggerRebuild() {
    const rollupProcess = this.processes.get('rollup');
    if (rollupProcess) {
      rollupProcess.kill('SIGUSR2'); // Signal rollup to rebuild
    }
  }

  /**
   * Stop all processes
   */
  stop() {
    console.log('\n🛑 Stopping development server...');
    
    for (const [name, process] of this.processes) {
      console.log(`🛑 Stopping ${name}...`);
      process.kill();
    }
    
    // Unlink package
    exec('npm unlink', { cwd: rootDir }, () => {
      console.log('✅ Package unlinked');
    });
    
    console.log('✅ Development server stopped');
    process.exit(0);
  }

  /**
   * Get status information
   */
  getStatus() {
    const uptime = Date.now() - this.startTime;
    const status = {
      uptime: Math.floor(uptime / 1000),
      processes: Array.from(this.processes.keys()),
      buildQueue: this.buildQueue.length,
      isBuilding: this.isBuilding
    };
    
    return status;
  }
}

// Create and start the development server
const devServer = new DevServer();

// Handle graceful shutdown
process.on('SIGINT', () => {
  devServer.stop();
});

process.on('SIGTERM', () => {
  devServer.stop();
});

// Start the server
devServer.start().catch((error) => {
  console.error('❌ Failed to start development server:', error);
  process.exit(1);
}); 