#!/usr/bin/env node

/**
 * Hot Reloading Development Script for Sherlock Monitoring
 * 
 * Simple and efficient hot reloading for:
 * - Backend (Rollup watch + automatic linking)
 * - Frontend (React dev server)
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🚀 Starting Sherlock Monitoring Hot Reload Development...');
console.log('📦 Package: @sherlock/monitoring');
console.log('🔄 Hot reloading enabled');
console.log('');

// Start backend watcher (Rollup)
console.log('🔧 Starting backend watcher...');
const rollupProcess = spawn('npm', ['run', 'watch:backend'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true
});

// Start frontend dev server
console.log('🎨 Starting frontend dev server...');
const frontendProcess = spawn('npm', ['start'], {
  cwd: join(rootDir, 'frontend/react-dashboard'),
  stdio: 'inherit',
  shell: true
});

// Handle process termination
const cleanup = () => {
  console.log('\n🛑 Stopping development processes...');
  rollupProcess.kill();
  frontendProcess.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

console.log('✅ Development processes started!');
console.log('📊 Backend: http://localhost:3001/monitoring');
console.log('🎨 Frontend: http://localhost:3000');
console.log('📦 Package: npm link @sherlock/monitoring');
console.log('');
console.log('💡 Press Ctrl+C to stop all processes'); 