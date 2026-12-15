import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  generateScoutReport,
  getWeeklyTrainingEffect,
} from '@rewrite-fc/engine';
import type { InMemoryUniverseStore, StoredUniverse } from '../store/universeStore.js';
import {
  InMemoryTransferCoordinator,
  TransferConflictError,
  TransferValidationError,
} from '../services/transferService.js';

const TransferBodySchema = z.object({
  buyerClubId: z.string().min(1),
  sellerClubId: z.string().min(1),
  playerId: z.string().min(1),
  feeMinor: z.string().regex(/^[0-9]+$/),
  expectedVersion: z.number().int().positive().optional(),
});

const TrainingBodySchema = z.object({
  clubId: z.string().min(1),
  focus: z.enum(['CONDITIONING', 'TACTICS', 'SET_PIECES', 'RECOVERY']),
});

function requireMember(
  req: FastifyRequest,
  reply: FastifyReply,
  store: InMemoryUniverseStore,
  universeId: string,
): StoredUniverse | null {
  const userId = req.headers['x-user-id'];
  if (typeof userId !== 'string' || userId.trim().length === 0) {
    void reply.code(401).send({ error: 'UNAUTHORIZED', message: 'x-user-id header is required' });
    return null;
  }
  const universe = store.getUniverse(universeId);
  if (!universe) {
    void reply.code(404).send({ error: 'NOT_FOUND', message: 'Universe not found' });
    return null;
  }
  if (!store.isMember(universeId, userId.trim())) {
    void reply.code(403).send({ error: 'FORBIDDEN', message: 'User is not a member of this universe' });
    return null;
  }
  return universe;
}

export function registerClubOpsRoutes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
  transfers: InMemoryTransferCoordinator = new InMemoryTransferCoordinator(),
): void {
  // POST /v1/universes/:id/transfers
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/transfers',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const idempotencyKey = req.headers['idempotency-key'];
      if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
        return reply.code(400).send({
          error: 'MISSING_IDEMPOTENCY_KEY',
          message: 'Idempotency-Key header is required',
        });
      }

      const parsed = TransferBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      try {
        const result = await transfers.executeTransfer(universe, {
          universeId: universe.id,
          buyerClubId: parsed.data.buyerClubId,
          sellerClubId: parsed.data.sellerClubId,
          playerId: parsed.data.playerId,
          feeMinor: BigInt(parsed.data.feeMinor),
          idempotencyKey: idempotencyKey.trim(),
          expectedVersion: parsed.data.expectedVersion,
        });

        return reply.code(result.replayed ? 200 : 201).send(result);
      } catch (err: unknown) {
        if (err instanceof TransferConflictError) {
          return reply.code(409).send({ error: 'CONFLICT', message: err.message });
        }
        if (err instanceof TransferValidationError) {
          return reply.code(422).send({ error: 'UNPROCESSABLE', message: err.message });
        }
        const message = err instanceof Error ? err.message : 'Transfer failed';
        return reply.code(400).send({ error: 'BAD_REQUEST', message });
      }
    },
  );

  // POST /v1/universes/:id/training
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/training',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const parsed = TrainingBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const club = universe.clubs.find((c) => c.id === parsed.data.clubId);
      if (!club) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Club not found in universe' });
      }

      const effect = getWeeklyTrainingEffect(parsed.data.focus);
      for (const p of club.players) {
        const nextStamina = p.stamina + effect.staminaDelta;
        p.stamina = Math.max(1500, Math.min(10000, nextStamina));
      }

      return reply.send({
        universeId: universe.id,
        clubId: club.id,
        appliedFocus: effect.focus,
        effect,
      });
    },
  );

  // GET /v1/universes/:id/scout/:playerId
  app.get<{ Params: { id: string; playerId: string }; Querystring: { scoutLevel?: string } }>(
    '/v1/universes/:id/scout/:playerId',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const player = universe.clubs
        .flatMap((c) => c.players)
        .find((p) => p.id === req.params.playerId);

      if (!player) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Player not found in universe' });
      }

      const scoutLevel = req.query.scoutLevel ? Number(req.query.scoutLevel) : 60;
      const report = generateScoutReport({
        playerId: player.id,
        trueOverall: player.overall,
        truePotential: player.potential,
        scoutLevel: Number.isFinite(scoutLevel) ? scoutLevel : 60,
        seed: universe.seed + player.overall * 17,
      });

      return reply.send({
        universeId: universe.id,
        report,
      });
    },
  );
}
