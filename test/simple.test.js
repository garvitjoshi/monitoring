import { describe, it, expect, beforeEach, afterEach } from 'jest';
import express from 'express';
import { MonitoringService } from '../src/index.js';

describe('MonitoringService', () => {
  let app;

  beforeEach(() => {
    app = express();
  });

  afterEach(() => {
    // Cleanup
  });

  it('should create a monitoring service instance', () => {
    const monitoring = new MonitoringService();
    expect(monitoring).toBeDefined();
    expect(monitoring.config).toBeDefined();
  });

  it('should integrate with express app', async () => {
    const monitoring = await MonitoringService.integrate(app, {
      basePath: '/test-monitoring'
    });

    expect(monitoring).toBeDefined();
    expect(monitoring.getRouter).toBeDefined();
    expect(monitoring.getMiddleware).toBeDefined();
  });

  it('should detect configuration level', async () => {
    const monitoring = new MonitoringService();
    await monitoring.initialize();
    
    expect(monitoring.level).toBeDefined();
    expect(['level1', 'level2', 'level3', 'fallback']).toContain(monitoring.level);
  });

  it('should provide health information', async () => {
    const monitoring = new MonitoringService();
    await monitoring.initialize();
    
    const health = monitoring.healthInfo();
    expect(health.status).toBe('healthy');
    expect(health.timestamp).toBeDefined();
    expect(health.uptime).toBeDefined();
  });

  it('should log messages', async () => {
    const monitoring = new MonitoringService();
    await monitoring.initialize();
    
    // Should not throw
    monitoring.log('info', { message: 'Test log' });
    monitoring.log('error', { error: 'Test error' });
  });
}); 