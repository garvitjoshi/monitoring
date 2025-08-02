#!/usr/bin/env node

/**
 * 🚀 Optimized Development Workflow for Monitoring Package
 * 
 * This script automates the development process to eliminate manual steps:
 * 1. Watches for changes in src/
 * 2. Auto-rebuilds the package
 * 3. Auto-relinks the package
 * 4. Provides status updates
 */

import { spawn, execSync } from 'child_process';
import { watch } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

console.log('🚀 Starting Optimized Development Workflow...');
console.log('📦 Package: @sherlock/monitoring');
console.log('🎯 Mode: Auto-rebuild & Auto-link');

let isBuilding = false;
let buildTimeout = null;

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
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runCommand(command, options = {}) {
  return new Promise((resolve, reject) => {
    const [cmd, ...args] = command.split(' ');
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      cwd: projectRoot,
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

async function buildPackage() {
  if (isBuilding) {
    log('⏳ Build already in progress, skipping...', 'yellow');
    return;
  }

  isBuilding = true;
  log('🔨 Building package...', 'blue');
  
  try {
    await runCommand('npm run build:backend');
    log('✅ Build completed successfully!', 'green');
    
    // Auto-link after successful build
    await linkPackage();
  } catch (error) {
    log(`❌ Build failed: ${error.message}`, 'red');
  } finally {
    isBuilding = false;
  }
}

async function linkPackage() {
  log('🔗 Linking package...', 'blue');
  
  try {
    // Unlink first to avoid conflicts
    try {
      await runCommand('npm unlink');
    } catch (e) {
      // Ignore unlink errors
    }
    
    await runCommand('npm link');
    log('✅ Package linked successfully!', 'green');
    log('💡 Use in your project: npm link @sherlock/monitoring', 'cyan');
  } catch (error) {
    log(`❌ Linking failed: ${error.message}`, 'red');
  }
}

function debounceBuild() {
  if (buildTimeout) {
    clearTimeout(buildTimeout);
  }
  
  buildTimeout = setTimeout(() => {
    buildPackage();
  }, 1000); // 1 second debounce
}

function startFileWatcher() {
  log('👀 Watching for changes in src/...', 'cyan');
  
  const srcPath = join(projectRoot, 'src');
  
  watch(srcPath, { recursive: true }, (eventType, filename) => {
    if (filename && !filename.includes('node_modules') && !filename.includes('.git')) {
      log(`📝 Change detected: ${filename}`, 'yellow');
      debounceBuild();
    }
  });
}

async function showStatus() {
  log('\n📊 Current Status:', 'bright');
  
  try {
    // Check if package is built
    const fs = await import('fs');
    const distExists = fs.existsSync(join(projectRoot, 'dist'));
    log(`  📦 Built: ${distExists ? '✅ Yes' : '❌ No'}`, distExists ? 'green' : 'red');
    
    // Check if package is linked
    try {
      const linked = execSync('npm ls -g --depth=0', { encoding: 'utf8' });
      const isLinked = linked.includes('@sherlock/monitoring');
      log(`  🔗 Linked: ${isLinked ? '✅ Yes' : '❌ No'}`, isLinked ? 'green' : 'red');
    } catch (e) {
      log('  🔗 Linked: ❌ No', 'red');
    }
  } catch (error) {
    log(`  ❌ Status check failed: ${error.message}`, 'red');
  }
}

async function initialize() {
  log('\n🎯 Initializing development workflow...', 'bright');
  
  // Initial build and link
  await buildPackage();
  
  // Show status
  await showStatus();
  
  // Start watching
  startFileWatcher();
  
  log('\n🚀 Development workflow is ready!', 'green');
  log('📝 Make changes to src/ files and they will auto-rebuild and auto-link', 'cyan');
  log('🛑 Press Ctrl+C to stop', 'yellow');
  
  // Show usage instructions
  log('\n📋 Usage Instructions:', 'bright');
  log('1. Make changes to any file in src/', 'cyan');
  log('2. Package will auto-rebuild and auto-link', 'cyan');
  log('3. In your project: npm link @sherlock/monitoring', 'cyan');
  log('4. Changes are immediately available in your project', 'cyan');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  log('\n🛑 Shutting down development workflow...', 'yellow');
  if (buildTimeout) {
    clearTimeout(buildTimeout);
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  log('\n🛑 Shutting down development workflow...', 'yellow');
  if (buildTimeout) {
    clearTimeout(buildTimeout);
  }
  process.exit(0);
});

// Start the workflow
initialize().catch(error => {
  log(`❌ Failed to initialize workflow: ${error.message}`, 'red');
  process.exit(1);
}); 