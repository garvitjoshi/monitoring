import { Worker } from 'worker_threads';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Background Workers Manager
 * 
 * Handles heavy processing tasks in background threads:
 * - Log parsing and analysis
 * - Data aggregation
 * - Report generation
 * - Export operations
 * - ML model training
 */
export class BackgroundWorkersManager {
  constructor(options = {}) {
    this.config = {
      maxWorkers: options.maxWorkers || 4,
      workerTimeout: options.workerTimeout || 30000, // 30 seconds
      enableWorkerPool: options.enableWorkerPool ?? true,
      ...options
    };

    this.workers = new Map();
    this.taskQueue = [];
    this.activeWorkers = 0;
    this.isShutdown = false;
  }

  /**
   * Initialize worker pool
   */
  async initialize() {
    if (!this.config.enableWorkerPool) return;

    try {
      console.log(`🔧 [Workers] Initializing ${this.config.maxWorkers} background workers`);
      
      for (let i = 0; i < this.config.maxWorkers; i++) {
        await this.createWorker(`worker-${i}`);
      }
      
      console.log('✅ [Workers] Background workers initialized');
    } catch (error) {
      console.error('❌ [Workers] Failed to initialize workers:', error);
    }
  }

  /**
   * Create a new worker
   */
  async createWorker(name) {
    try {
      const worker = new Worker(path.join(__dirname, 'worker-scripts/logProcessor.js'), {
        workerData: {
          name,
          config: this.config
        }
      });

      worker.on('message', (message) => {
        this.handleWorkerMessage(name, message);
      });

      worker.on('error', (error) => {
        console.error(`❌ [Workers] Worker ${name} error:`, error);
        this.handleWorkerError(name, error);
      });

      worker.on('exit', (code) => {
        console.log(`🔌 [Workers] Worker ${name} exited with code ${code}`);
        this.handleWorkerExit(name, code);
      });

      this.workers.set(name, {
        worker,
        busy: false,
        lastUsed: Date.now()
      });

      return worker;
    } catch (error) {
      console.error(`❌ [Workers] Failed to create worker ${name}:`, error);
      throw error;
    }
  }

  /**
   * Submit task to worker
   */
  async submitTask(taskType, data, options = {}) {
    if (this.isShutdown) {
      throw new Error('Workers manager is shutdown');
    }

    return new Promise((resolve, reject) => {
      const task = {
        id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: taskType,
        data,
        options,
        resolve,
        reject,
        timestamp: Date.now()
      };

      // Add to queue
      this.taskQueue.push(task);

      // Process queue
      this.processQueue();
    });
  }

  /**
   * Process task queue
   */
  async processQueue() {
    if (this.taskQueue.length === 0) return;

    // Find available worker
    const availableWorker = this.findAvailableWorker();
    if (!availableWorker) return;

    const task = this.taskQueue.shift();
    const workerName = availableWorker.name;
    const worker = this.workers.get(workerName);

    try {
      worker.busy = true;
      worker.lastUsed = Date.now();

      // Send task to worker
      worker.worker.postMessage({
        taskId: task.id,
        type: task.type,
        data: task.data,
        options: task.options
      });

      // Set timeout
      const timeout = setTimeout(() => {
        this.handleTaskTimeout(task, workerName);
      }, this.config.workerTimeout);

      // Store task reference
      worker.currentTask = { ...task, timeout };

    } catch (error) {
      console.error(`❌ [Workers] Failed to submit task to worker ${workerName}:`, error);
      task.reject(error);
      worker.busy = false;
    }
  }

  /**
   * Find available worker
   */
  findAvailableWorker() {
    for (const [name, worker] of this.workers) {
      if (!worker.busy) {
        return { name, worker };
      }
    }
    return null;
  }

  /**
   * Handle worker message
   */
  handleWorkerMessage(workerName, message) {
    const worker = this.workers.get(workerName);
    if (!worker || !worker.currentTask) return;

    const { taskId, result, error } = message;

    if (taskId === worker.currentTask.id) {
      // Clear timeout
      if (worker.currentTask.timeout) {
        clearTimeout(worker.currentTask.timeout);
      }

      // Resolve or reject task
      if (error) {
        worker.currentTask.reject(new Error(error));
      } else {
        worker.currentTask.resolve(result);
      }

      // Mark worker as available
      worker.busy = false;
      worker.currentTask = null;

      // Process next task
      this.processQueue();
    }
  }

  /**
   * Handle worker error
   */
  handleWorkerError(workerName, error) {
    const worker = this.workers.get(workerName);
    if (worker && worker.currentTask) {
      worker.currentTask.reject(error);
      worker.busy = false;
      worker.currentTask = null;
    }

    // Recreate worker
    this.recreateWorker(workerName);
  }

  /**
   * Handle worker exit
   */
  handleWorkerExit(workerName, code) {
    const worker = this.workers.get(workerName);
    if (worker && worker.currentTask) {
      worker.currentTask.reject(new Error(`Worker exited with code ${code}`));
    }

    this.workers.delete(workerName);
    
    // Recreate worker if not shutting down
    if (!this.isShutdown) {
      this.createWorker(workerName);
    }
  }

  /**
   * Handle task timeout
   */
  handleTaskTimeout(task, workerName) {
    const worker = this.workers.get(workerName);
    if (worker && worker.currentTask && worker.currentTask.id === task.id) {
      worker.currentTask.reject(new Error('Task timeout'));
      worker.busy = false;
      worker.currentTask = null;
    }
  }

  /**
   * Recreate worker
   */
  async recreateWorker(workerName) {
    try {
      const oldWorker = this.workers.get(workerName);
      if (oldWorker && oldWorker.worker) {
        oldWorker.worker.terminate();
      }

      await this.createWorker(workerName);
      console.log(`🔄 [Workers] Recreated worker ${workerName}`);
    } catch (error) {
      console.error(`❌ [Workers] Failed to recreate worker ${workerName}:`, error);
    }
  }

  /**
   * Get worker statistics
   */
  getWorkerStats() {
    const stats = {
      totalWorkers: this.workers.size,
      busyWorkers: 0,
      availableWorkers: 0,
      queuedTasks: this.taskQueue.length,
      workerDetails: []
    };

    for (const [name, worker] of this.workers) {
      if (worker.busy) {
        stats.busyWorkers++;
      } else {
        stats.availableWorkers++;
      }

      stats.workerDetails.push({
        name,
        busy: worker.busy,
        lastUsed: worker.lastUsed,
        currentTask: worker.currentTask ? {
          id: worker.currentTask.id,
          type: worker.currentTask.type,
          timestamp: worker.currentTask.timestamp
        } : null
      });
    }

    return stats;
  }

  /**
   * Shutdown all workers
   */
  async shutdown() {
    console.log('🛑 [Workers] Shutting down background workers...');
    
    this.isShutdown = true;

    // Clear task queue
    for (const task of this.taskQueue) {
      task.reject(new Error('Workers manager shutdown'));
    }
    this.taskQueue = [];

    // Terminate all workers
    const terminationPromises = [];
    for (const [name, worker] of this.workers) {
      if (worker.currentTask) {
        worker.currentTask.reject(new Error('Workers manager shutdown'));
      }
      terminationPromises.push(worker.worker.terminate());
    }

    await Promise.all(terminationPromises);
    this.workers.clear();

    console.log('✅ [Workers] Background workers shutdown complete');
  }
}

export default BackgroundWorkersManager; 