import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { AuthAuditStore } from '../src/services/authService.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

describe('Auth & IP/Port Access Audit Logging (FLOW-1)', () => {
  it('registers, logs in, verifies /v1/auth/me, and records IP/UA in access_audit_log', async () => {
    const authStore = new AuthAuditStore();
    const app = buildServer(
      loadServerEnv({ NODE_ENV: 'test', JWT_SECRET: 'test-super-secret-jwt-key-1234' }),
      new InMemoryUniverseStore(),
      authStore,
    );

    // 1. Register with x-forwarded-for
    const regRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      headers: {
        'x-forwarded-for': '88.241.10.25, 10.0.0.1',
        'user-agent': 'RewriteFC-iOS/1.0',
      },
      payload: {
        email: 'emre@rewritefc.com',
        username: 'emre10',
        password: 'superSecretPassword1',
        acceptTerms: true,
      },
    });
    expect(regRes.statusCode).toBe(201);
    const regBody = regRes.json<{
      token: string;
      user: { id: string; username: string; email: string };
    }>();
    expect(regBody.token.split('.')).toHaveLength(3);
    expect(regBody.user.username).toBe('emre10');

    // 2. Login with cf-connecting-ip
    const loginRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      headers: {
        'cf-connecting-ip': '176.88.42.99',
        'user-agent': 'RewriteFC-Android/1.0',
      },
      payload: {
        identifier: 'emre10',
        password: 'superSecretPassword1',
      },
    });
    expect(loginRes.statusCode).toBe(200);
    const loginBody = loginRes.json<{ token: string }>();

    // Wrong password -> 401
    const badLogin = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      payload: { identifier: 'emre10', password: 'wrong' },
    });
    expect(badLogin.statusCode).toBe(401);

    // 3. GET /v1/auth/me with Bearer JWT
    const meRes = await app.inject({
      method: 'GET',
      url: '/v1/auth/me',
      headers: { authorization: `Bearer ${loginBody.token}` },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json<{ user: { email: string } }>().user.email).toBe('emre@rewritefc.com');

    // 4. Verify access_audit_log captured real IPs and user agents
    const logs = authStore.getAuditLogs();
    expect(logs).toHaveLength(2);
    expect(logs[0]?.action).toBe('REGISTER');
    expect(logs[0]?.ipAddress).toBe('88.241.10.25');
    expect(logs[0]?.userAgent).toBe('RewriteFC-iOS/1.0');
    expect(logs[1]?.action).toBe('LOGIN');
    expect(logs[1]?.ipAddress).toBe('176.88.42.99');
    expect(logs[1]?.userAgent).toBe('RewriteFC-Android/1.0');
  });
});
