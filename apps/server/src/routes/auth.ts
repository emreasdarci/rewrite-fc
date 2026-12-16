import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ServerEnv } from '../config.js';
import {
  AuthAuditStore,
  signJwt,
  verifyJwt,
  verifyPassword,
} from '../services/authService.js';

const RegisterBodySchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi girin.'),
  username: z.string().min(3, 'Kullanıcı adı en az 3 karakter olmalı.').max(32),
  displayName: z.string().min(2).max(50).optional(),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalı.').max(128),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'KVKK ve Topluluk Kuralları onayı zorunludur.' }),
  }),
});

const LoginBodySchema = z.object({
  identifier: z.string().min(1, 'E-posta veya kullanıcı adı zorunludur.'),
  password: z.string().min(1, 'Şifre zorunludur.'),
});

export function registerAuthRoutes(
  app: FastifyInstance,
  authStore: AuthAuditStore,
  env: ServerEnv,
): void {
  // POST /v1/auth/register
  app.post('/v1/auth/register', async (req, reply) => {
    const parsed = RegisterBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Geçersiz kayıt bilgileri.',
        issues: parsed.error.issues,
      });
    }

    try {
      const user = authStore.createUser({
        email: parsed.data.email,
        username: parsed.data.username,
        displayName: parsed.data.displayName ?? parsed.data.username,
        password: parsed.data.password,
      });

      const audit = authStore.recordAudit(req, 'REGISTER', user.id);
      const token = signJwt(
        { sub: user.id, email: user.email, username: user.username },
        env.JWT_SECRET,
      );

      return reply.code(201).send({
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          displayName: user.displayName,
        },
        auditId: audit.id,
      });
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message : 'REGISTER_FAILED';
      if (code === 'EMAIL_EXISTS' || code === 'USERNAME_EXISTS') {
        return reply.code(409).send({
          error: code,
          message:
            code === 'EMAIL_EXISTS'
              ? 'Bu e-posta adresi zaten kayıtlı.'
              : 'Bu kullanıcı adı zaten alınmış.',
        });
      }
      return reply.code(400).send({ error: 'BAD_REQUEST', message: code });
    }
  });

  // POST /v1/auth/login
  app.post('/v1/auth/login', async (req, reply) => {
    const parsed = LoginBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Giriş bilgileri eksik.',
      });
    }

    const user = authStore.findByIdentifier(parsed.data.identifier);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return reply.code(401).send({
        error: 'INVALID_CREDENTIALS',
        message: 'E-posta/kullanıcı adı veya şifre hatalı.',
      });
    }

    const audit = authStore.recordAudit(req, 'LOGIN', user.id);
    const token = signJwt(
      { sub: user.id, email: user.email, username: user.username },
      env.JWT_SECRET,
    );

    return reply.send({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
      },
      auditId: audit.id,
    });
  });

  // POST /v1/auth/guest — one-tap unique guest/demo account with isolated session
  app.post('/v1/auth/guest', async (req, reply) => {
    const user = authStore.createGuestUser();
    const audit = authStore.recordAudit(req, 'GUEST_LOGIN', user.id);
    const token = signJwt(
      { sub: user.id, email: user.email, username: user.username },
      env.JWT_SECRET,
    );

    return reply.code(201).send({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        isGuest: user.isGuest,
        activeUniverseId: user.activeUniverseId,
        activeClubId: user.activeClubId,
      },
      auditId: audit.id,
    });
  });

  // GET /v1/auth/me
  app.get('/v1/auth/me', async (req, reply) => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'UNAUTHORIZED', message: 'Oturum gerekli.' });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifyJwt(token, env.JWT_SECRET);
    if (!payload) {
      return reply.code(401).send({ error: 'INVALID_TOKEN', message: 'Oturum süresi dolmuş.' });
    }

    const user = authStore.findById(payload.sub);
    if (!user) {
      return reply.code(401).send({ error: 'USER_NOT_FOUND' });
    }

    return reply.send({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        isGuest: user.isGuest,
        activeUniverseId: user.activeUniverseId,
        activeClubId: user.activeClubId,
      },
    });
  });
}
