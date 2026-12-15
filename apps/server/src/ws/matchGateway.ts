import type { FastifyInstance } from 'fastify';
import {
  DEFAULT_LIVE_PACING_SECONDS,
  WsClientMessageSchema,
  type WsServerMessage,
} from '@rewrite-fc/engine';
import type { InMemoryUniverseStore } from '../store/universeStore.js';

export interface LiveCommandRecord {
  commandId: string;
  fixtureId: string;
  userId: string;
  step: number;
  side: 'home' | 'away';
  payload: unknown;
}

/**
 * Live WebSocket Match Gateway controller (`/v1/ws`).
 * Supports SUBSCRIBE (with afterSeq resync), SNAPSHOT, EVENT, COMMAND, and ACK.
 */
export class MatchWsGateway {
  private readonly queuedCommands = new Map<string, LiveCommandRecord[]>();

  constructor(private readonly store: InMemoryUniverseStore) {}

  handleClientMessage(
    userId: string,
    rawMessage: unknown,
  ): WsServerMessage[] {
    const parsed = WsClientMessageSchema.safeParse(rawMessage);
    if (!parsed.success) {
      return [
        {
          type: 'ACK',
          refId: 'unknown',
          ok: false,
          reason: 'INVALID_WS_MESSAGE',
        },
      ];
    }

    const msg = parsed.data;
    if (!this.store.isMember(msg.universeId, userId)) {
      return [
        {
          type: 'ACK',
          refId: msg.type === 'COMMAND' ? msg.commandId : msg.fixtureId,
          ok: false,
          reason: 'FORBIDDEN_UNIVERSE',
        },
      ];
    }

    const universe = this.store.getUniverse(msg.universeId);
    const fixture = universe?.fixtures.find((f) => f.id === msg.fixtureId);
    if (!universe || !fixture) {
      return [
        {
          type: 'ACK',
          refId: msg.type === 'COMMAND' ? msg.commandId : msg.fixtureId,
          ok: false,
          reason: 'FIXTURE_NOT_FOUND',
        },
      ];
    }

    if (msg.type === 'SUBSCRIBE') {
      const events = universe.matchEvents.get(fixture.id) ?? [];
      const currentSeq = events.length > 0 ? events[events.length - 1]!.seq : 0;

      const responses: WsServerMessage[] = [
        {
          type: 'SNAPSHOT',
          fixtureId: fixture.id,
          currentSeq,
          homeGoals: fixture.homeGoals ?? 0,
          awayGoals: fixture.awayGoals ?? 0,
          status: fixture.status === 'COMPLETED' ? 'COMPLETED' : 'LIVE',
          pacingSeconds: DEFAULT_LIVE_PACING_SECONDS,
        },
      ];

      // Resync all events with seq > afterSeq
      for (const ev of events) {
        if (ev.seq > msg.afterSeq) {
          responses.push({
            type: 'EVENT',
            fixtureId: fixture.id,
            seq: ev.seq,
            minute: ev.minute,
            eventType: ev.type,
            side: ev.side,
            detail: ev.detail,
          });
        }
      }

      responses.push({
        type: 'ACK',
        refId: fixture.id,
        ok: true,
      });

      return responses;
    }

    // COMMAND: queue live sub / tactic change and ACK
    const list = this.queuedCommands.get(fixture.id) ?? [];
    list.push({
      commandId: msg.commandId,
      fixtureId: fixture.id,
      userId,
      step: msg.step,
      side: msg.side,
      payload: msg.payload,
    });
    this.queuedCommands.set(fixture.id, list);

    return [
      {
        type: 'ACK',
        refId: msg.commandId,
        ok: true,
      },
    ];
  }

  getQueuedCommands(fixtureId: string): readonly LiveCommandRecord[] {
    return this.queuedCommands.get(fixtureId) ?? [];
  }
}

export function registerWsHttpFallbackRoute(
  app: FastifyInstance,
  gateway: MatchWsGateway,
): void {
  // HTTP-upgrade / protocol endpoint for /v1/ws (also testable directly via app.inject)
  app.post('/v1/ws', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const messages = gateway.handleClientMessage(userId.trim(), req.body);
    return reply.send({ messages });
  });
}
