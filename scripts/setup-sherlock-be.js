#!/usr/bin/env node

/**
 * 🏠 Sherlock-BE Setup Script
 * 
 * This script helps set up sherlock-BE to work with the monitoring package:
 * 1. Links the monitoring package
 * 2. Adds monitoring integration to sherlock-BE
 * 3. Sets up development workflow
 */

import { spawn, execSync } from 'child_process';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const monitoringRoot = join(__dirname, '..');
const sherlockBERoot = join(monitoringRoot, '..', 'sherlock-BE');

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
      cwd: options.cwd || sherlockBERoot,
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

async function setupSherlockBE() {
  log('🏠 Setting up Sherlock-BE with Monitoring Package...', 'bright');
  
  try {
    // Check if sherlock-BE exists
    if (!fs.existsSync(sherlockBERoot)) {
      log('❌ sherlock-BE directory not found!', 'red');
      log(`Expected location: ${sherlockBERoot}`, 'yellow');
      log('Please ensure sherlock-BE is in the same parent directory as monitoring', 'yellow');
      return;
    }

    log('📦 Installing sherlock-BE dependencies...', 'blue');
    await runCommand('npm install');

    log('🔗 Linking monitoring package...', 'blue');
    await runCommand('npm link @sherlock/monitoring');

    log('🔨 Building monitoring package...', 'blue');
    await runCommand('npm run build:backend', { cwd: monitoringRoot });

    log('✅ Sherlock-BE setup completed!', 'green');
    
    log('\n📋 Next Steps:', 'bright');
    log('1. Start the enhanced development workflow:', 'cyan');
    log('   cd monitoring && npm run dev:enhanced', 'yellow');
    log('2. In another terminal, start sherlock-BE:', 'cyan');
    log('   cd sherlock-BE && npm run dev', 'yellow');
    log('3. Make changes to any file and they will auto-rebuild', 'cyan');
    
    log('\n🎯 Available Commands:', 'bright');
    log('  npm run dev:enhanced  - Full development workflow (recommended)', 'cyan');
    log('  npm run dev:workflow  - Backend-only workflow', 'cyan');
    log('  npm run dev:frontend  - Frontend-only development', 'cyan');
    
    log('\n🌐 Access Points:', 'bright');
    log('  - Sherlock-BE: http://localhost:3000 (or your configured port)', 'cyan');
    log('  - React Dashboard: http://localhost:3000 (if using enhanced workflow)', 'cyan');
    log('  - Monitoring API: http://localhost:3000/monitoring', 'cyan');
    
    log('\n💡 Tips:', 'bright');
    log('  - Changes to monitoring/src/ auto-rebuild and auto-link', 'cyan');
    log('  - Changes to monitoring/frontend/ auto-rebuild', 'cyan');
    log('  - React dev server provides hot-reloading', 'cyan');
    log('  - Press Ctrl+C to stop the workflow', 'cyan');
    
  } catch (error) {
    log(`❌ Setup failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

// Start setup
setupSherlockBE(); 