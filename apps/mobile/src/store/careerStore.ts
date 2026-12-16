import {
  getSeasonData,
  type ClubData,
  type ScheduleConfig,
  type ScheduleMode,
} from '@rewrite-fc/engine';

export interface CareerSessionState {
  activeUniverseId: string | null;
  activeSeasonKey: string;
  activeClubSourceKey: string;
  activeClubId: string | null;
  scheduleMode: ScheduleMode;
  scheduleConfig: ScheduleConfig;
  username: string;
  isGuest: boolean;
}

/**
 * Strictly resolves the user's selected club by `clubSourceKey` (never silently
 * reverting to clubs[0] when a valid clubSourceKey is provided).
 */
export function resolveManagedClub(
  seasonKey: string,
  clubSourceKey: string,
): { managedClub: ClubData; opponentClub: ClubData } {
  const season = getSeasonData(seasonKey);
  const found = season.clubs.find((c) => c.sourceKey === clubSourceKey);
  if (!found) {
    throw new Error(
      `Selected club "${clubSourceKey}" does not exist in season "${seasonKey}"`,
    );
  }
  const opponent =
    season.clubs.find((c) => c.sourceKey !== found.sourceKey) ?? found;
  return { managedClub: found, opponentClub: opponent };
}

export function formatScheduleBadge(
  mode: ScheduleMode,
  config: ScheduleConfig,
): string {
  switch (mode) {
    case 'INSTANT_READY':
      return 'Anında • Hazır Olduğunda';
    case 'HOURLY':
      return `Saatlik Lig • Her ${config.intervalHours ?? 2} Saatte`;
    case 'DAILY':
      return `Günlük Lig • Her Gün ${String(config.dailyHourLocal ?? 20).padStart(2, '0')}:00`;
    case 'WEEKLY_REALISTIC':
      return 'Haftalık Fikstür • Cuma–Pzt';
  }
}
