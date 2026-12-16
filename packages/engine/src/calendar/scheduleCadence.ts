export type ScheduleMode =
  | 'INSTANT_READY'
  | 'HOURLY'
  | 'DAILY'
  | 'WEEKLY_REALISTIC';

export interface ScheduleConfig {
  /** Used when scheduleMode === 'HOURLY' (1, 2, or 4 hours) */
  intervalHours?: 1 | 2 | 4;
  /** Used when scheduleMode === 'DAILY' (0..23 local hour, default 20) */
  dailyHourLocal?: number;
  /** User timezone offset in minutes relative to UTC (e.g., +180 for TRT UTC+3) */
  timezoneOffsetMinutes?: number;
}

export interface SchedulableFixtureInput {
  id: string;
  roundNumber: number;
}

export interface ScheduledFixtureTime {
  fixtureId: string;
  roundNumber: number;
  kickoffAtMs: number;
  slotLabelTr: string;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

const WEEKLY_SLOTS: ReadonlyArray<{
  dayFromFriday: number;
  localHour: number;
  labelTr: string;
}> = [
  { dayFromFriday: 0, localHour: 20, labelTr: 'Cuma 20:00' },
  { dayFromFriday: 1, localHour: 16, labelTr: 'Cumartesi 16:00' },
  { dayFromFriday: 1, localHour: 19, labelTr: 'Cumartesi 19:00' },
  { dayFromFriday: 2, localHour: 16, labelTr: 'Pazar 16:00' },
  { dayFromFriday: 2, localHour: 19, labelTr: 'Pazar 19:00' },
  { dayFromFriday: 3, localHour: 20, labelTr: 'Pazartesi 20:00' },
];

/**
 * Computes deterministic kickoff timestamps (UTC ms) for every fixture based on
 * the user's selected scheduleMode and scheduleConfig.
 */
export function computeFixtureKickoffTimestamps(
  fixtures: readonly SchedulableFixtureInput[],
  startUtcMs: number,
  mode: ScheduleMode,
  config: ScheduleConfig = {},
): ScheduledFixtureTime[] {
  const tzOffsetMs = (config.timezoneOffsetMinutes ?? 180) * 60 * 1000;
  const intervalHours = config.intervalHours ?? 2;
  const dailyHour = config.dailyHourLocal ?? 20;

  // Group fixture indices within each round to assign realistic weekly slots
  const roundCounts = new Map<number, number>();
  const results: ScheduledFixtureTime[] = [];

  for (const fixture of fixtures) {
    const idxInRound = roundCounts.get(fixture.roundNumber) ?? 0;
    roundCounts.set(fixture.roundNumber, idxInRound + 1);
    const roundOffset = Math.max(0, fixture.roundNumber - 1);

    if (mode === 'INSTANT_READY') {
      results.push({
        fixtureId: fixture.id,
        roundNumber: fixture.roundNumber,
        kickoffAtMs: startUtcMs,
        slotLabelTr: 'Hazır Olduğunda',
      });
      continue;
    }

    if (mode === 'HOURLY') {
      const kickoffAtMs = startUtcMs + (roundOffset + 1) * intervalHours * HOUR_MS;
      results.push({
        fixtureId: fixture.id,
        roundNumber: fixture.roundNumber,
        kickoffAtMs,
        slotLabelTr: `Her ${intervalHours} Saatte`,
      });
      continue;
    }

    if (mode === 'DAILY') {
      // Align to next day at dailyHour in user's local timezone
      const localDayStart =
        Math.floor((startUtcMs + tzOffsetMs) / DAY_MS) * DAY_MS;
      const targetLocalMs =
        localDayStart + (roundOffset + 1) * DAY_MS + dailyHour * HOUR_MS;
      results.push({
        fixtureId: fixture.id,
        roundNumber: fixture.roundNumber,
        kickoffAtMs: targetLocalMs - tzOffsetMs,
        slotLabelTr: `Her Gün ${String(dailyHour).padStart(2, '0')}:00`,
      });
      continue;
    }

    // WEEKLY_REALISTIC: Friday 20:00, Saturday 16:00/19:00, Sunday 16:00/19:00, Monday 20:00
    const slot = WEEKLY_SLOTS[idxInRound % WEEKLY_SLOTS.length]!;
    const localDayStart =
      Math.floor((startUtcMs + tzOffsetMs) / DAY_MS) * DAY_MS;
    // Anchor base Friday: shift by days until Friday (UTC epoch 1970-01-01 was Thursday -> dayIndex % 7 === 4 is Thu, 5 is Fri)
    const daysSinceEpoch = Math.floor((startUtcMs + tzOffsetMs) / DAY_MS);
    const weekdayFromThu = ((daysSinceEpoch % 7) + 7) % 7; // 0=Thu, 1=Fri, 2=Sat, 3=Sun, 4=Mon, 5=Tue, 6=Wed
    const daysUntilFriday = (1 - weekdayFromThu + 7) % 7 || 7;
    const baseFridayLocalMs = localDayStart + daysUntilFriday * DAY_MS;

    const targetLocalMs =
      baseFridayLocalMs +
      roundOffset * WEEK_MS +
      slot.dayFromFriday * DAY_MS +
      slot.localHour * HOUR_MS;

    results.push({
      fixtureId: fixture.id,
      roundNumber: fixture.roundNumber,
      kickoffAtMs: targetLocalMs - tzOffsetMs,
      slotLabelTr: slot.labelTr,
    });
  }

  return results;
}
