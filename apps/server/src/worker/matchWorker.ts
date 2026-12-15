import { canFinalizeWithFence } from '@rewrite-fc/engine';
import type { ServerEnv } from '../config.js';

export interface BullMqWorkerConfig {
  queueName: string;
  redisUrl: string;
  /** Respects Upstash free-tier command limits by avoiding aggressive polling */
  drainDelayMs: number;
  stalledIntervalMs: number;
  lockDurationMs: number;
  concurrency: number;
}

export function buildMatchWorkerConfig(env: ServerEnv): BullMqWorkerConfig {
  return {
    queueName: 'rewrite-fc-matchday',
    redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
    drainDelayMs: env.WORKER_IDLE_POLL_MS,
    stalledIntervalMs: Math.max(env.WORKER_IDLE_POLL_MS, 30_000),
    lockDurationMs: 60_000,
    concurrency: 2,
  };
}

export interface FixtureFenceState {
  fixtureId: string;
  activeFenceToken: number;
  finalized: boolean;
  finalizedByWorkerId: string | null;
}

/**
 * Manages monotonically increasing DB `worker_fence` tokens so that a crashed
 * or stalled BullMQ worker cannot corrupt or double-finalize a fixture.
 */
export class WorkerFenceManager {
  private readonly fences = new Map<string, FixtureFenceState>();

  acquireLease(fixtureId: string): number {
    const existing = this.fences.get(fixtureId);
    const nextToken = (existing?.activeFenceToken ?? 0) + 1;
    this.fences.set(fixtureId, {
      fixtureId,
      activeFenceToken: nextToken,
      finalized: existing?.finalized ?? false,
      finalizedByWorkerId: existing?.finalizedByWorkerId ?? null,
    });
    return nextToken;
  }

  tryFinalize(
    fixtureId: string,
    workerId: string,
    fenceToken: number,
  ): { finalized: boolean; reason?: string } {
    const state = this.fences.get(fixtureId);
    if (!state) {
      return { finalized: false, reason: 'NO_ACTIVE_LEASE' };
    }

    const check = canFinalizeWithFence(
      state.activeFenceToken,
      fenceToken,
      state.finalized,
    );
    if (!check.allowed) {
      return { finalized: false, reason: check.reason };
    }

    state.finalized = true;
    state.finalizedByWorkerId = workerId;
    return { finalized: true };
  }

  getState(fixtureId: string): FixtureFenceState | undefined {
    return this.fences.get(fixtureId);
  }
}
