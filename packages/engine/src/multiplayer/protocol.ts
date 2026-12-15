import { z } from 'zod';

/** Default live match pacing: 210 seconds (3.5 minutes — within 3-4 min target). */
export const DEFAULT_LIVE_PACING_SECONDS = 210;

export const WsSubscribeMessageSchema = z.object({
  type: z.literal('SUBSCRIBE'),
  universeId: z.string().min(1),
  fixtureId: z.string().min(1),
  afterSeq: z.number().int().nonnegative().default(0),
});

export const WsCommandMessageSchema = z.object({
  type: z.literal('COMMAND'),
  commandId: z.string().min(1),
  universeId: z.string().min(1),
  fixtureId: z.string().min(1),
  step: z.number().int().nonnegative(),
  side: z.enum(['home', 'away']),
  payload: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('SUB'),
      outPlayerId: z.string().min(1),
      inPlayerId: z.string().min(1),
    }),
    z.object({
      kind: z.literal('TACTIC_CHANGE'),
      mentality: z.enum([
        'ultra_defensive',
        'defensive',
        'balanced',
        'attacking',
        'all_out',
      ]),
      press: z.number().int().min(0).max(10000).optional(),
      tempo: z.number().int().min(0).max(10000).optional(),
    }),
  ]),
});

export const WsClientMessageSchema = z.discriminatedUnion('type', [
  WsSubscribeMessageSchema,
  WsCommandMessageSchema,
]);

export type WsClientMessage = z.infer<typeof WsClientMessageSchema>;

export interface WsSnapshotMessage {
  type: 'SNAPSHOT';
  fixtureId: string;
  currentSeq: number;
  homeGoals: number;
  awayGoals: number;
  status: 'LIVE' | 'COMPLETED';
  pacingSeconds: number;
}

export interface WsEventMessage {
  type: 'EVENT';
  fixtureId: string;
  seq: number;
  minute: number;
  eventType: string;
  side: 'home' | 'away' | 'neutral';
  detail?: string;
}

export interface WsAckMessage {
  type: 'ACK';
  refId: string;
  ok: boolean;
  reason?: string;
}

export type WsServerMessage =
  | WsSnapshotMessage
  | WsEventMessage
  | WsAckMessage;

/**
 * Validates worker_fence monotonicity so a crashed/stale worker cannot
 * overwrite or double-finalize a match after another worker acquired a newer lease.
 */
export function canFinalizeWithFence(
  activeFenceToken: number,
  workerFenceToken: number,
  alreadyFinalized: boolean,
): { allowed: boolean; reason?: string } {
  if (alreadyFinalized) {
    return { allowed: false, reason: 'MATCH_ALREADY_FINALIZED' };
  }
  if (workerFenceToken !== activeFenceToken) {
    return { allowed: false, reason: 'STALE_WORKER_FENCE' };
  }
  return { allowed: true };
}
