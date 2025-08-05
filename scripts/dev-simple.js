#!/usr/bin/env node

/**
 * Simple Hot Reloading Development Script
 * 
 * Uses concurrently to manage both backend and frontend processes
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🚀 Starting Simple Hot Reload Development...');
console.log('📦 Package: @sherlock/monitoring');
console.log('🔄 Hot reloading enabled for backend and frontend');
console.log('');

// Use concurrently to run both processes
const concurrentlyProcess = spawn('npx', ['concurrently', 
  '"npm run watch:backend"',
  '"cd frontend/react-dashboard && npm start"'
], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true
});

// Handle process termination
const cleanup = () => {
  console.log('\n🛑 Stopping development processes...');
  concurrentlyProcess.kill();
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