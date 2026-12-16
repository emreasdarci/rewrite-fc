import { describe, expect, it } from 'vitest';
import { computeFixtureKickoffTimestamps } from '../src/index.js';

describe('Schedule Cadence Kickoff Timestamps (FLOW-6)', () => {
  const sampleFixtures = [
    { id: 'f1', roundNumber: 1 },
    { id: 'f2', roundNumber: 1 },
    { id: 'f3', roundNumber: 2 },
  ];
  const baseMs = Date.UTC(2026, 7, 10, 12, 0, 0); // Monday 12:00 UTC

  it('INSTANT_READY keeps kickoff at startUtcMs', () => {
    const out = computeFixtureKickoffTimestamps(sampleFixtures, baseMs, 'INSTANT_READY');
    expect(out.every((o) => o.kickoffAtMs === baseMs)).toBe(true);
    expect(out[0]?.slotLabelTr).toBe('Hazır Olduğunda');
  });

  it('HOURLY spaces rounds by intervalHours (1, 2, or 4 hours)', () => {
    const out = computeFixtureKickoffTimestamps(sampleFixtures, baseMs, 'HOURLY', {
      intervalHours: 4,
    });
    expect(out[0]?.kickoffAtMs).toBe(baseMs + 4 * 3_600_000);
    expect(out[2]?.kickoffAtMs).toBe(baseMs + 8 * 3_600_000);
  });

  it('DAILY spaces rounds by 24h at user dailyHourLocal', () => {
    const out = computeFixtureKickoffTimestamps(sampleFixtures, baseMs, 'DAILY', {
      dailyHourLocal: 20,
      timezoneOffsetMinutes: 180,
    });
    expect(out[2]!.kickoffAtMs - out[0]!.kickoffAtMs).toBe(24 * 3_600_000);
    expect(out[0]?.slotLabelTr).toBe('Her Gün 20:00');
  });

  it('WEEKLY_REALISTIC assigns Friday/Saturday/Sunday/Monday slots across weeks', () => {
    const out = computeFixtureKickoffTimestamps(
      sampleFixtures,
      baseMs,
      'WEEKLY_REALISTIC',
      { timezoneOffsetMinutes: 180 },
    );
    expect(out[0]?.slotLabelTr).toBe('Cuma 20:00');
    expect(out[1]?.slotLabelTr).toBe('Cumartesi 16:00');
    expect(out[2]!.kickoffAtMs - out[0]!.kickoffAtMs).toBe(7 * 24 * 3_600_000);
  });
});
