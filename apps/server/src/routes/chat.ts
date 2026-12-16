import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { computeEscalatingMuteDurationMs } from '@rewrite-fc/engine';
import type { AuthAuditStore } from '../services/authService.js';
import type { InMemoryUniverseStore } from '../store/universeStore.js';

interface StoredEncryptedMessage {
  id: string;
  universeId: string;
  senderId: string;
  ciphertext: string;
  nonce: string;
  createdAt: string;
}

interface ModerationRecord {
  strikeCount: number;
  mutedUntilMs: number | null;
}

const PublicKeyBodySchema = z.object({
  publicKey: z.string().min(16).max(512),
});

const SendEncryptedMessageSchema = z.object({
  ciphertext: z.string().min(1).max(8192),
  nonce: z.string().min(8).max(256),
});

export function registerChatRoutes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
  authStore: AuthAuditStore,
): void {
  const publicKeys = new Map<string, string>();
  const messagesByUniverse = new Map<string, StoredEncryptedMessage[]>();
  const moderationByKey = new Map<string, ModerationRecord>();

  // PUT /v1/users/me/public-key — upload user's X25519 public key
  app.put('/v1/users/me/public-key', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const parsed = PublicKeyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }
    publicKeys.set(userId.trim(), parsed.data.publicKey);
    return reply.send({ saved: true, userId: userId.trim() });
  });

  // POST /v1/universes/:id/chat/messages — E2EE ciphertext-only send (enforces mute)
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/chat/messages',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const uid = userId.trim();
      if (!store.isMember(req.params.id, uid)) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      // Reject if currently muted
      const modKey = `${req.params.id}:${uid}`;
      const mod = moderationByKey.get(modKey);
      const now = Date.now();
      if (mod?.mutedUntilMs && now < mod.mutedUntilMs) {
        return reply.code(403).send({
          error: 'CHAT_MUTED',
          strikeCount: mod.strikeCount,
          mutedUntil: new Date(mod.mutedUntilMs).toISOString(),
          remainingMs: mod.mutedUntilMs - now,
        });
      }

      const parsed = SendEncryptedMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const list = messagesByUniverse.get(req.params.id) ?? [];
      const msg: StoredEncryptedMessage = {
        id: `msg-${list.length + 1}`,
        universeId: req.params.id,
        senderId: uid,
        ciphertext: parsed.data.ciphertext,
        nonce: parsed.data.nonce,
        createdAt: new Date(now).toISOString(),
      };
      list.push(msg);
      messagesByUniverse.set(req.params.id, list);

      return reply.code(201).send({ message: msg });
    },
  );

  // GET /v1/universes/:id/chat/messages
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id/chat/messages',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      if (!store.isMember(req.params.id, userId.trim())) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }
      return reply.send({
        messages: messagesByUniverse.get(req.params.id) ?? [],
      });
    },
  );

  // POST /v1/universes/:id/chat/strike — logs IP/Port + enforces escalating mute/ban
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/chat/strike',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const uid = userId.trim();
      if (!store.isMember(req.params.id, uid)) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      // Record IP + remote port in access_audit_log
      const audit = authStore.recordAudit(req, 'CHAT_STRIKE', uid);

      const modKey = `${req.params.id}:${uid}`;
      const prev = moderationByKey.get(modKey) ?? {
        strikeCount: 0,
        mutedUntilMs: null,
      };
      const nextStrike = prev.strikeCount + 1;
      const muteDurationMs = computeEscalatingMuteDurationMs(nextStrike);
      const now = Date.now();
      const mutedUntilMs = muteDurationMs > 0 ? now + muteDurationMs : null;

      moderationByKey.set(modKey, {
        strikeCount: nextStrike,
        mutedUntilMs,
      });

      return reply.send({
        strikeCount: nextStrike,
        muted: mutedUntilMs !== null,
        muteDurationMs,
        mutedUntil: mutedUntilMs ? new Date(mutedUntilMs).toISOString() : null,
        auditId: audit.id,
      });
    },
  );
}
