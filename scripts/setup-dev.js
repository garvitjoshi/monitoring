#!/usr/bin/env node

/**
 * Development Setup Script for Sherlock Monitoring
 * 
 * Installs dependencies and prepares the development environment
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🔧 Setting up Sherlock Monitoring Development Environment...');
console.log('');

async function runCommand(command, args, cwd = rootDir) {
  return new Promise((resolve, reject) => {
    console.log(`📦 Running: ${command} ${args.join(' ')}`);
    
    const process = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: true
    });
    
    process.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
    
    process.on('error', (error) => {
      reject(error);
    });
  });
}

async function setup() {
  try {
    // Install root dependencies
    console.log('📦 Installing root dependencies...');
    await runCommand('npm', ['install']);
    
    // Install frontend dependencies
    console.log('🎨 Installing frontend dependencies...');
    const frontendDir = join(rootDir, 'frontend/react-dashboard');
    await runCommand('npm', ['install'], frontendDir);
    
    // Build backend
    console.log('🔧 Building backend...');
    await runCommand('npm', ['run', 'build:backend']);
    
    // Link package
    console.log('🔗 Linking package...');
    await runCommand('npm', ['link']);
    
    console.log('');
    console.log('✅ Development environment setup complete!');
    console.log('');
    console.log('🚀 Available commands:');
    console.log('  npm run dev:hot     - Simple hot reloading');
    console.log('  npm run dev:server  - Full development server');
    console.log('  npm run dev:full    - Full development server');
    console.log('  npm run build       - Build backend');
    console.log('  npm run watch:backend - Watch backend changes');
    console.log('');
    console.log('📊 Backend: http://localhost:3001/monitoring');
    console.log('🎨 Frontend: http://localhost:3000');
    console.log('📦 Package: npm link @sherlock/monitoring');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

setup(); 