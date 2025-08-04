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
   * Initialize background workers
   */
  async initialize() {
    try {
      // Initialize workers
      for (let i = 0; i < this.config.maxWorkers; i++) {
        await this.createWorker(`worker-${i + 1}`);
      }
      
    } catch (error) {
      console.error('❌ [Workers] Failed to initialize workers:', error);
      throw error;
    }
  }

  /**
   * Create a new worker
   */
  async createWorker(name) {
    try {
      const worker = {
        id: name,
        status: 'idle',
        taskCount: 0,
        lastTask: null,
        createdAt: new Date()
      };
      
      this.workers.set(name, worker);
      
    } catch (error) {
      console.error(`❌ [Workers] Failed to create worker ${name}:`, error);
      throw error;
    }
  }

  /**
   * Submit task to worker
   */
  async submitTask(workerName, task) {
    try {
      const worker = this.workers.get(workerName);
      if (!worker) {
        throw new Error(`Worker ${workerName} not found`);
      }
      
      // Update worker status
      worker.status = 'busy';
      worker.taskCount++;
      worker.lastTask = task;
      
      // Process task
      const result = await this.processTask(task);
      
      // Update worker status
      worker.status = 'idle';
      
      return result;
      
    } catch (error) {
      console.error(`❌ [Workers] Failed to submit task to worker ${workerName}:`, error);
      throw error;
    }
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
  handleWorkerError(name, error) {
    console.error(`❌ [Workers] Worker ${name} error:`, error);
    
    // Mark worker as failed
    const worker = this.workers.get(name);
    if (worker) {
      worker.status = 'failed';
      worker.lastError = error;
    }
  }

  /**
   * Handle worker exit
   */
  handleWorkerExit(name, code) {
    // Mark worker as exited
    const worker = this.workers.get(name);
    if (worker) {
      worker.status = 'exited';
      worker.exitCode = code;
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
    try {
      // Clear all workers
      this.workers.clear();
      
    } catch (error) {
      console.error('❌ [Workers] Error during shutdown:', error);
    }
  }
}

export default BackgroundWorkersManager; 