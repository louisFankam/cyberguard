export interface QueueJob<T = any> {
  id: string;
  type: string;
  data: T;
  priority: number;
  attempts: number;
  maxAttempts: number;
  delay?: number;
  createdAt: number;
  scheduledFor: number;
  startedAt?: number;
  completedAt?: number;
  failedAt?: number;
  error?: string;
  status: 'waiting' | 'processing' | 'completed' | 'failed';
}

export interface QueueOptions {
  concurrency?: number;
  defaultMaxAttempts?: number;
  defaultDelay?: number;
  retryDelay?: number;
  stalledInterval?: number;
}

export class Queue {
  private jobs: Map<string, QueueJob> = new Map();
  private processing: Set<string> = new Set();
  private options: Required<QueueOptions>;
  private isProcessing = false;
  private intervals: NodeJS.Timeout[] = [];

  constructor(options: QueueOptions = {}) {
    this.options = {
      concurrency: 5,
      defaultMaxAttempts: 3,
      defaultDelay: 0,
      retryDelay: 5000,
      stalledInterval: 30000,
      ...options
    };
    this.startCleaner();
    this.startProcessor();
  }

  /**
   * Ajoute un job à la queue
   */
  add<T>(type: string, data: T, options: {
    priority?: number;
    delay?: number;
    maxAttempts?: number;
  } = {}): string {
    const id = this.generateJobId();
    const job: QueueJob<T> = {
      id,
      type,
      data,
      priority: options.priority || 0,
      attempts: 0,
      maxAttempts: options.maxAttempts || this.options.defaultMaxAttempts,
      delay: options.delay || this.options.defaultDelay,
      createdAt: Date.now(),
      scheduledFor: Date.now() + (options.delay || 0),
      status: 'waiting'
    };

    this.jobs.set(id, job);
    console.log(`[Queue] Job ${id} (${type}) added with priority ${job.priority}`);
    return id;
  }

  /**
   * Récupère le prochain job à traiter
   */
  private getNextJob(): QueueJob | null {
    const now = Date.now();
    let bestJob: QueueJob | null = null;

    for (const job of this.jobs.values()) {
      if (job.status !== 'waiting' || job.scheduledFor > now) {
        continue;
      }

      if (!bestJob ||
          job.priority > bestJob.priority ||
          (job.priority === bestJob.priority && job.createdAt < bestJob.createdAt)) {
        bestJob = job;
      }
    }

    return bestJob;
  }

  /**
   * Traite les jobs en attente
   */
  private async processJobs() {
    if (this.isProcessing || this.processing.size >= this.options.concurrency) {
      return;
    }

    this.isProcessing = true;

    while (this.processing.size < this.options.concurrency) {
      const job = this.getNextJob();
      if (!job) {
        break;
      }

      this.processing.add(job.id);
      job.status = 'processing';
      job.startedAt = Date.now();

      // Traiter le job en arrière-plan pour ne pas bloquer
      this.processJob(job).catch(error => {
        console.error(`[Queue] Error processing job ${job.id}:`, error);
      });
    }

    this.isProcessing = false;
  }

  /**
   * Traite un job individuel
   */
  private async processJob(job: QueueJob) {
    try {
      console.log(`[Queue] Processing job ${job.id} (${job.type})`);

      // Trouver le handler pour ce type de job
      const handler = this.getHandler(job.type);
      if (!handler) {
        throw new Error(`No handler for job type: ${job.type}`);
      }

      // Exécuter le handler
      await handler(job.data);

      // Marquer comme complété
      job.status = 'completed';
      job.completedAt = Date.now();
      console.log(`[Queue] Job ${job.id} completed successfully`);

    } catch (error) {
      job.attempts++;
      console.error(`[Queue] Job ${job.id} failed (attempt ${job.attempts}):`, error);

      if (job.attempts >= job.maxAttempts) {
        job.status = 'failed';
        job.failedAt = Date.now();
        job.error = error instanceof Error ? error.message : String(error);
        console.error(`[Queue] Job ${job.id} failed permanently after ${job.attempts} attempts`);
      } else {
        // Réessayer plus tard
        job.status = 'waiting';
        job.scheduledFor = Date.now() + this.options.retryDelay;
        console.log(`[Queue] Job ${job.id} scheduled for retry at ${new Date(job.scheduledFor).toISOString()}`);
      }
    } finally {
      this.processing.delete(job.id);
    }
  }

  /**
   * Enregistre un handler pour un type de job
   */
  private handlers: Map<string, (data: any) => Promise<void>> = new Map();

  registerHandler(type: string, handler: (data: any) => Promise<void>) {
    this.handlers.set(type, handler);
    console.log(`[Queue] Handler registered for type: ${type}`);
  }

  private getHandler(type: string): ((data: any) => Promise<void>) | undefined {
    return this.handlers.get(type);
  }

  /**
   * Nettoie les anciens jobs complétés/échoués
   */
  private startCleaner() {
    const interval = setInterval(() => {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000; // 24 heures
      let cleaned = 0;

      for (const [id, job] of this.jobs.entries()) {
        if ((job.status === 'completed' || job.status === 'failed') &&
            job.createdAt < cutoff) {
          this.jobs.delete(id);
          cleaned++;
        }
      }

      if (cleaned > 0) {
        console.log(`[Queue] Cleaned ${cleaned} old jobs`);
      }
    }, 60 * 60 * 1000); // Toutes les heures

    this.intervals.push(interval);
  }

  /**
   * Démarre le processeur de queue
   */
  private startProcessor() {
    const interval = setInterval(() => {
      this.processJobs();
    }, 1000); // Vérifier chaque seconde

    this.intervals.push(interval);
  }

  /**
   * Arrête la queue
   */
  stop() {
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    console.log('[Queue] Stopped');
  }

  /**
   * Récupère les statistiques
   */
  getStats() {
    const stats = {
      total: this.jobs.size,
      waiting: 0,
      processing: this.processing.size,
      completed: 0,
      failed: 0,
      processingIds: Array.from(this.processing)
    };

    for (const job of this.jobs.values()) {
      stats[job.status]++;
    }

    return stats;
  }

  /**
   * Récupère un job par son ID
   */
  getJob(id: string): QueueJob | null {
    return this.jobs.get(id) || null;
  }

  /**
   * Annule un job
   */
  cancel(id: string): boolean {
    const job = this.jobs.get(id);
    if (job && job.status === 'waiting') {
      job.status = 'failed';
      job.failedAt = Date.now();
      job.error = 'Cancelled';
      console.log(`[Queue] Job ${id} cancelled`);
      return true;
    }
    return false;
  }

  /**
   * Génère un ID de job unique
   */
  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Réorganise les jobs par priorité (utilitaire)
   */
  getJobsByPriority(): QueueJob[] {
    return Array.from(this.jobs.values())
      .filter(job => job.status === 'waiting')
      .sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return a.createdAt - b.createdAt;
      });
  }
}

// Instance globale de la queue
export const queue = new Queue({
  concurrency: 3,
  defaultMaxAttempts: 3,
  retryDelay: 10000
});