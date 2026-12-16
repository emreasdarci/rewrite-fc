import { describe, expect, it } from 'vitest';
import { buildServer } from '../src/index.js';
import { loadServerEnv } from '../src/config.js';
import { AuthAuditStore } from '../src/services/authService.js';
import { InMemoryUniverseStore } from '../src/store/universeStore.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';

describe('E2EE Group Chat & Escalating Strike/Mute System (FLOW-3)', () => {
  it('stores ciphertext-only messages, logs IP on CHAT_STRIKE, and enforces 1h/24h/7d/90d mutes', async () => {
    const store = new InMemoryUniverseStore();
    const authStore = new AuthAuditStore();
    const app = buildServer(loadServerEnv({ NODE_ENV: 'test' }), store, authStore);

    // Upload X25519 public key
    const pkRes = await app.inject({
      method: 'PUT',
      url: '/v1/users/me/public-key',
      headers: { 'x-user-id': OWNER_ID },
      payload: { publicKey: 'x25519_pub_base64_example_key_123456' },
    });
    expect(pkRes.statusCode).toBe(200);

    // Create universe
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/universes',
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        name: 'E2EE Chat League',
        seasonKey: '2023-24',
        clubSourceKey: '2023-24-galatasaray',
        seed: 202324,
      },
    });
    const { id: universeId } = createRes.json<{ id: string }>();

    // Send E2EE ciphertext-only message
    const msgRes = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/messages`,
      headers: { 'x-user-id': OWNER_ID },
      payload: {
        ciphertext: 'aGVsbG8tZW5jcnlwdGVkLWNpcGhlcnRleHQ=',
        nonce: 'nonce_1234567890',
      },
    });
    expect(msgRes.statusCode).toBe(201);
    expect('plaintext' in msgRes.json<{ message: Record<string, unknown> }>().message).toBe(false);

    // Strikes 1 & 2 -> warning only (not muted)
    const s1 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID, 'x-forwarded-for': '95.10.20.30' },
    });
    const s2 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID, 'x-forwarded-for': '95.10.20.30' },
    });
    expect(s1.json<{ muted: boolean }>().muted).toBe(false);
    expect(s2.json<{ muted: boolean }>().muted).toBe(false);

    // Strike 3 -> 1 hour mute -> chat send rejected with 403 CHAT_MUTED
    const s3 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID, 'x-forwarded-for': '95.10.20.30' },
    });
    expect(s3.json<{ muted: boolean; muteDurationMs: number }>().muted).toBe(true);
    expect(s3.json<{ muteDurationMs: number }>().muteDurationMs).toBe(3_600_000);

    const blockedMsg = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/messages`,
      headers: { 'x-user-id': OWNER_ID },
      payload: { ciphertext: 'blocked', nonce: 'nonce_99999999' },
    });
    expect(blockedMsg.statusCode).toBe(403);
    expect(blockedMsg.json<{ error: string; remainingMs: number }>().error).toBe('CHAT_MUTED');
    expect(blockedMsg.json<{ remainingMs: number }>().remainingMs).toBeGreaterThan(0);

    // Strikes 4 (24h), 5 (7d), 6 (90d)
    const s4 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID },
    });
    const s5 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID },
    });
    const s6 = await app.inject({
      method: 'POST',
      url: `/v1/universes/${universeId}/chat/strike`,
      headers: { 'x-user-id': OWNER_ID },
    });
    expect(s4.json<{ muteDurationMs: number }>().muteDurationMs).toBe(24 * 3_600_000);
    expect(s5.json<{ muteDurationMs: number }>().muteDurationMs).toBe(7 * 24 * 3_600_000);
    expect(s6.json<{ muteDurationMs: number }>().muteDurationMs).toBe(90 * 24 * 3_600_000);

    // Verify CHAT_STRIKE IP logged in access_audit_log
    const strikeLogs = authStore.getAuditLogs().filter((l) => l.action === 'CHAT_STRIKE');
    expect(strikeLogs).toHaveLength(6);
    expect(strikeLogs[0]?.ipAddress).toBe('95.10.20.30');
  });
});
