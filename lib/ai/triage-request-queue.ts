import { randomUUID } from "node:crypto";

import {
  MAX_QUEUE_DELAY_MS,
  MIN_QUEUE_DELAY_MS,
} from "./constants";

export type QueueJobStatus = "pending" | "processing" | "completed" | "failed";

export type QueueJob = {
  id: string;
  label: string;
  status: QueueJobStatus;
  messageCount: number;
  batchIndex?: number;
  batchCount?: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  error?: string;
};

export type QueueSnapshot = {
  queueLength: number;
  pendingCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  isProcessing: boolean;
  currentJob: QueueJob | null;
  jobs: QueueJob[];
};

type QueueTask<T> = {
  jobId: string;
  run: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

export type TriageRequestQueueOptions = {
  minDelayMs?: number;
  maxDelayMs?: number;
  maxHistory?: number;
};

export class TriageRequestQueue {
  private readonly minDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly maxHistory: number;
  private readonly jobs = new Map<string, QueueJob>();
  private readonly pending: QueueTask<unknown>[] = [];
  private processing = false;
  private lastCompletedAt = 0;

  constructor(options: TriageRequestQueueOptions = {}) {
    this.minDelayMs = options.minDelayMs ?? MIN_QUEUE_DELAY_MS;
    this.maxDelayMs = options.maxDelayMs ?? MAX_QUEUE_DELAY_MS;
    this.maxHistory = options.maxHistory ?? 50;
  }

  enqueue<T>(input: {
    label: string;
    messageCount: number;
    batchIndex?: number;
    batchCount?: number;
    run: () => Promise<T>;
  }): Promise<T> {
    const jobId = randomUUID();
    const job: QueueJob = {
      id: jobId,
      label: input.label,
      status: "pending",
      messageCount: input.messageCount,
      batchIndex: input.batchIndex,
      batchCount: input.batchCount,
      createdAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, job);
    this.pruneHistory();

    return new Promise<T>((resolve, reject) => {
      this.pending.push({
        jobId,
        run: input.run,
        resolve: (value) => resolve(value as T),
        reject,
      });

      void this.processQueue();
    });
  }

  getSnapshot(): QueueSnapshot {
    const jobs = [...this.jobs.values()].sort((left, right) =>
      right.createdAt.localeCompare(left.createdAt),
    );

    const pendingCount = jobs.filter((job) => job.status === "pending").length;
    const processingCount = jobs.filter((job) => job.status === "processing").length;
    const completedCount = jobs.filter((job) => job.status === "completed").length;
    const failedCount = jobs.filter((job) => job.status === "failed").length;
    const currentJob = jobs.find((job) => job.status === "processing") ?? null;

    return {
      queueLength: pendingCount + processingCount,
      pendingCount,
      processingCount,
      completedCount,
      failedCount,
      isProcessing: this.processing || processingCount > 0,
      currentJob,
      jobs: jobs.slice(0, this.maxHistory),
    };
  }

  private async processQueue(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;

    while (this.pending.length > 0) {
      await this.waitForSlot();

      const task = this.pending.shift();
      if (!task) {
        break;
      }

      const job = this.jobs.get(task.jobId);
      if (job) {
        job.status = "processing";
        job.startedAt = new Date().toISOString();
      }

      try {
        const result = await task.run();

        if (job) {
          job.status = "completed";
          job.completedAt = new Date().toISOString();
          job.error = undefined;
        }

        task.resolve(result);
      } catch (error) {
        if (job) {
          job.status = "failed";
          job.completedAt = new Date().toISOString();
          job.error = error instanceof Error ? error.message : "Queue job failed.";
        }

        task.reject(error);
      } finally {
        this.lastCompletedAt = Date.now();
      }
    }

    this.processing = false;
  }

  private async waitForSlot(): Promise<void> {
    const delayMs = this.getDelayMs();
    const elapsed = Date.now() - this.lastCompletedAt;
    const waitMs = delayMs - elapsed;

    if (this.lastCompletedAt > 0 && waitMs > 0) {
      await sleep(waitMs);
    }
  }

  private getDelayMs(): number {
    if (this.minDelayMs >= this.maxDelayMs) {
      return this.minDelayMs;
    }

    return (
      this.minDelayMs +
      Math.floor(Math.random() * (this.maxDelayMs - this.minDelayMs + 1))
    );
  }

  private pruneHistory(): void {
    if (this.jobs.size <= this.maxHistory) {
      return;
    }

    const completedJobs = [...this.jobs.entries()]
      .filter(([, job]) => job.status === "completed" || job.status === "failed")
      .sort((left, right) => left[1].createdAt.localeCompare(right[1].createdAt));

    while (this.jobs.size > this.maxHistory && completedJobs.length > 0) {
      const [jobId] = completedJobs.shift()!;
      this.jobs.delete(jobId);
    }
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

declare global {
  var __triageRequestQueue: TriageRequestQueue | undefined;
}

export function getTriageRequestQueue(
  options: TriageRequestQueueOptions = {},
): TriageRequestQueue {
  if (!globalThis.__triageRequestQueue) {
    globalThis.__triageRequestQueue = new TriageRequestQueue({
      minDelayMs: options.minDelayMs ?? MIN_QUEUE_DELAY_MS,
      maxDelayMs: options.maxDelayMs ?? MAX_QUEUE_DELAY_MS,
    });
  }

  return globalThis.__triageRequestQueue;
}

export function resetTriageRequestQueue(): void {
  globalThis.__triageRequestQueue = undefined;
}

export function getTriageQueueSnapshot(): QueueSnapshot {
  return getTriageRequestQueue().getSnapshot();
}
