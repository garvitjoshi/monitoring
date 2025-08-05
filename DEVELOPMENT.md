# Sherlock Monitoring - Development Guide

## 🚀 Quick Start

### 1. Setup Development Environment
```bash
npm run setup:dev
```

This will:
- Install all dependencies (root + frontend)
- Build the backend
- Link the package globally

### 2. Start Hot Reloading Development

#### Option A: Simple Hot Reloading
```bash
npm run dev:simple
```

#### Option B: Full Development Server
```bash
npm run dev:full
```

#### Option C: Manual Hot Reloading
```bash
npm run dev:hot
```

## 🔄 Hot Reloading Features

### Backend Hot Reloading
- **Rollup Watch**: Automatically rebuilds backend on file changes
- **Package Linking**: Automatically links the package after each build
- **Error Recovery**: Restarts processes on failures

### Frontend Hot Reloading
- **React Dev Server**: Hot reloading for React components
- **Fast Refresh**: Instant updates without losing state
- **Error Overlay**: Shows errors in browser

## 📊 Development URLs

- **Backend Dashboard**: http://localhost:3001/monitoring
- **Frontend Dev Server**: http://localhost:3000
- **Package**: `npm link @sherlock/monitoring`

## 🛠️ Available Commands

### Development
```bash
npm run dev:simple     # Simple hot reloading (recommended)
npm run dev:full       # Full development server
npm run dev:hot        # Manual hot reloading
npm run dev:server     # Advanced development server
```

### Building
```bash
npm run build          # Build backend
npm run build:backend  # Build backend only
npm run build:frontend # Build frontend only
npm run build:all      # Build both backend and frontend
npm run watch:backend  # Watch backend changes
```

### Setup
```bash
npm run setup:dev      # Setup development environment
npm run link           # Link package globally
npm run unlink         # Unlink package
```

## 🔧 Development Workflow

### 1. Making Backend Changes
1. Edit files in `src/`
2. Rollup automatically rebuilds
3. Package is automatically linked
4. Changes are immediately available

### 2. Making Frontend Changes
1. Edit files in `frontend/react-dashboard/src/`
2. React Dev Server hot reloads
3. Changes appear instantly in browser

### 3. Testing Changes
1. Use the test-monitoring server to test backend changes
2. Use the React dev server to test frontend changes
3. Both servers run simultaneously

## 🐛 Troubleshooting

### Backend Not Building
```bash
npm run build:backend
npm run link
```

### Frontend Not Starting
```bash
cd frontend/react-dashboard
npm install
npm start
```

### Package Not Linked
```bash
npm run link
# In your project: npm link @sherlock/monitoring
```

### Port Conflicts
- Backend: Change port in your test server
- Frontend: React will automatically find next available port

## 📁 Project Structure

```
monitoring/
├── src/                    # Backend source code
├── frontend/react-dashboard/  # Frontend React app
├── dist/                  # Built backend files
├── scripts/               # Development scripts
│   ├── dev-simple.js     # Simple hot reloading
│   ├── dev-server.js     # Full development server
│   └── setup-dev.js      # Setup script
└── package.json          # Package configuration
```

## 🎯 Best Practices

1. **Use `npm run dev:simple`** for most development work
2. **Test changes immediately** in the test-monitoring server
3. **Keep both servers running** during development
4. **Use the dashboard** to monitor your changes
5. **Check the console** for build errors and warnings

## 🚀 Production Build

When ready for production:

```bash
npm run build:all
```

This creates optimized builds for both backend and frontend. 