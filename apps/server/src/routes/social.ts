import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  PRESS_CONFERENCE_TEMPLATES,
  QUICK_REACTIONS,
} from '@rewrite-fc/engine';
import type { ExpoPushService } from '../services/pushService.js';

const PressPostSchema = z.object({
  universeId: z.string().min(1),
  templateId: z.string().min(1),
  reaction: z.string().optional(),
});

const ReportSchema = z.object({
  targetUserId: z.string().min(1),
  reason: z.enum(['ABUSE', 'SPAM', 'IMPERSONATION', 'OTHER']),
  details: z.string().max(400).optional(),
});

export function registerSocialRoutes(
  app: FastifyInstance,
  pushService: ExpoPushService,
): void {
  const blockedByUser = new Map<string, Set<string>>();
  const reports: Array<{
    id: string;
    reporterUserId: string;
    targetUserId: string;
    reason: string;
    details?: string;
  }> = [];
  const deletedUsers = new Set<string>();

  // GET /v1/social/press-templates
  app.get('/v1/social/press-templates', async () => ({
    templates: PRESS_CONFERENCE_TEMPLATES,
    quickReactions: QUICK_REACTIONS,
  }));

  // POST /v1/social/press-conference
  app.post('/v1/social/press-conference', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    if (deletedUsers.has(userId.trim())) {
      return reply.code(410).send({ error: 'ACCOUNT_DELETED' });
    }

    const parsed = PressPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    const template = PRESS_CONFERENCE_TEMPLATES.find(
      (t) => t.id === parsed.data.templateId,
    );
    if (!template) {
      return reply.code(404).send({ error: 'TEMPLATE_NOT_FOUND' });
    }

    return reply.code(201).send({
      posted: true,
      universeId: parsed.data.universeId,
      authorUserId: userId.trim(),
      template,
      reaction: parsed.data.reaction ?? null,
    });
  });

  // PUT /v1/blocks/:userId — Store-compliant User Block
  app.put<{ Params: { userId: string } }>(
    '/v1/blocks/:userId',
    async (req, reply) => {
      const actorId = req.headers['x-user-id'];
      if (typeof actorId !== 'string' || actorId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const targetId = req.params.userId;
      if (actorId.trim() === targetId) {
        return reply.code(400).send({ error: 'CANNOT_BLOCK_SELF' });
      }

      const set = blockedByUser.get(actorId.trim()) ?? new Set<string>();
      set.add(targetId);
      blockedByUser.set(actorId.trim(), set);

      return reply.send({
        blocked: true,
        targetUserId: targetId,
        blockedCount: set.size,
      });
    },
  );

  // POST /v1/reports — Store-compliant Content/User Report
  app.post('/v1/reports', async (req, reply) => {
    const actorId = req.headers['x-user-id'];
    if (typeof actorId !== 'string' || actorId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const parsed = ReportSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    const reportId = `rep-${reports.length + 1}`;
    reports.push({
      id: reportId,
      reporterUserId: actorId.trim(),
      targetUserId: parsed.data.targetUserId,
      reason: parsed.data.reason,
      details: parsed.data.details,
    });

    return reply.code(201).send({
      reported: true,
      reportId,
    });
  });

  // DELETE /v1/me — Store-compliant Account Deletion (Apple 5.1.1 / Google Play)
  app.delete('/v1/me', async (req, reply) => {
    const actorId = req.headers['x-user-id'];
    if (typeof actorId !== 'string' || actorId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const uid = actorId.trim();
    deletedUsers.add(uid);
    blockedByUser.delete(uid);
    pushService.removeUserTokens(uid);

    return reply.send({
      deleted: true,
      userId: uid,
    });
  });
}
