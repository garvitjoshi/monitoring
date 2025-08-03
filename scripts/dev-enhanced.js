#!/usr/bin/env node

/**
 * 🚀 Enhanced Development Workflow
 * 
 * Handles development for both:
 * - sherlock-BE (main application)
 * - monitoring package (backend + frontend)
 * 
 * Features:
 * - Auto-rebuild monitoring backend
 * - Auto-link monitoring package
 * - React dev server with hot-reloading
 * - File watching for both projects
 */

import { spawn, execSync } from 'child_process';
import { watch } from 'fs';
import { join, relative } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Configuration
const config = {
  monitoringRoot: projectRoot,
  sherlockBERoot: join(projectRoot, '..', 'sherlock-BE'),
  reactDashboardRoot: join(projectRoot, 'frontend/react-dashboard'),
  packageName: '@sherlock/monitoring'
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`${colors[color]}[${timestamp}] ${message}${colors.reset}`);
}

function runCommand(command, options = {}) {
  return new Promise((resolve, reject) => {
    const [cmd, ...args] = command.split(' ');
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      cwd: options.cwd || config.monitoringRoot,
      ...options
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with code ${code}`));
      }
    });
  });
}

class EnhancedDevWorkflow {
  constructor() {
    this.processes = new Map();
    this.isRunning = false;
  }

  async start() {
    log('🚀 Starting Enhanced Development Workflow...', 'bright');
    log(`📦 Monitoring Root: ${config.monitoringRoot}`, 'blue');
    log(`🏠 Sherlock-BE Root: ${config.sherlockBERoot}`, 'blue');
    
    this.isRunning = true;

    try {
      // 1. Build monitoring backend initially
      await this.buildMonitoringBackend();
      
      // 2. Link the package
      await this.linkPackage();
      
      // 3. Start React dev server
      await this.startReactDevServer();
      
      // 4. Start file watchers
      this.startFileWatchers();
      
      // 5. Start sherlock-BE (if exists)
      await this.startSherlockBE();
      
      log('✅ Enhanced development workflow started!', 'green');
      log('📝 Make changes to any file and they will auto-rebuild', 'cyan');
      log('🌐 React Dashboard: http://localhost:3000', 'cyan');
      log('🔄 Press Ctrl+C to stop all processes', 'yellow');
      
    } catch (error) {
      log(`❌ Failed to start workflow: ${error.message}`, 'red');
      this.stop();
    }
  }

  async buildMonitoringBackend() {
    log('🔨 Building monitoring backend...', 'blue');
    try {
      await runCommand('npm run build:backend');
      log('✅ Monitoring backend built successfully', 'green');
    } catch (error) {
      log(`⚠️ Backend build failed: ${error.message}`, 'yellow');
    }
  }

  async linkPackage() {
    log('🔗 Linking monitoring package...', 'blue');
    try {
      await runCommand('npm link');
      log('✅ Package linked successfully', 'green');
    } catch (error) {
      log(`⚠️ Package linking failed: ${error.message}`, 'yellow');
    }
  }

  async startReactDevServer() {
    log('🎨 Starting React dev server...', 'blue');
    
    const reactProcess = spawn('npm', ['start'], {
      cwd: config.reactDashboardRoot,
      stdio: 'inherit'
    });

    this.processes.set('react', reactProcess);
    
    reactProcess.on('close', (code) => {
      if (this.isRunning) {
        log('🔄 React dev server stopped, restarting...', 'yellow');
        setTimeout(() => this.startReactDevServer(), 1000);
      }
    });
  }

  startFileWatchers() {
    log('👀 Starting file watchers...', 'blue');
    
    // Watch monitoring backend files
    this.watchDirectory(join(config.monitoringRoot, 'src'), 'backend', async (filePath) => {
      if (filePath.endsWith('.js') || filePath.endsWith('.ts')) {
        log(`🔄 Backend file changed: ${relative(config.monitoringRoot, filePath)}`, 'yellow');
        await this.rebuildBackend();
      }
    });
    
    // Watch React frontend files
    this.watchDirectory(join(config.reactDashboardRoot, 'src'), 'frontend', (filePath) => {
      if (filePath.endsWith('.js') || filePath.endsWith('.jsx') || filePath.endsWith('.css')) {
        log(`🔄 Frontend file changed: ${relative(config.reactDashboardRoot, filePath)}`, 'yellow');
        // React dev server handles hot-reloading automatically
      }
    });
  }

  watchDirectory(dir, name, callback) {
    try {
      watch(dir, { recursive: true }, (eventType, filename) => {
        if (filename && this.isRunning) {
          const filePath = join(dir, filename);
          callback(filePath);
        }
      });
      log(`👀 Watching ${name} files in: ${relative(config.monitoringRoot, dir)}`, 'cyan');
    } catch (error) {
      log(`⚠️ Could not watch ${name} directory: ${error.message}`, 'yellow');
    }
  }

  async rebuildBackend() {
    try {
      await this.buildMonitoringBackend();
      await this.linkPackage();
      log('✅ Backend rebuilt and relinked', 'green');
    } catch (error) {
      log(`❌ Backend rebuild failed: ${error.message}`, 'red');
    }
  }

  async startSherlockBE() {
    // Check if sherlock-BE exists and has a dev script
    try {
      const packageJsonPath = join(config.sherlockBERoot, 'package.json');
      const packageJson = JSON.parse(execSync('cat package.json', { 
        cwd: config.sherlockBERoot, 
        encoding: 'utf8' 
      }));
      
      if (packageJson.scripts && packageJson.scripts.dev) {
        log('🏠 Starting sherlock-BE development server...', 'blue');
        
        const sherlockProcess = spawn('npm', ['run', 'dev'], {
          cwd: config.sherlockBERoot,
          stdio: 'inherit'
        });
        
        this.processes.set('sherlock', sherlockProcess);
        
        sherlockProcess.on('close', (code) => {
          if (this.isRunning) {
            log('🔄 Sherlock-BE stopped, restarting...', 'yellow');
            setTimeout(() => this.startSherlockBE(), 1000);
          }
        });
      } else {
        log('ℹ️ No dev script found in sherlock-BE, skipping...', 'cyan');
      }
    } catch (error) {
      log('ℹ️ sherlock-BE not found or no package.json, skipping...', 'cyan');
    }
  }

  stop() {
    log('🛑 Stopping enhanced development workflow...', 'yellow');
    this.isRunning = false;
    
    for (const [name, process] of this.processes) {
      log(`🛑 Stopping ${name} process...`, 'yellow');
      process.kill('SIGTERM');
    }
    
    log('✅ All processes stopped', 'green');
    process.exit(0);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  workflow.stop();
});

process.on('SIGTERM', () => {
  workflow.stop();
});

// Start the workflow
const workflow = new EnhancedDevWorkflow();
workflow.start(); 