import {
  assertBalancedLedger,
  type LedgerEntryInput,
} from './ledger.js';

export type CoachTacticalStyle =
  | 'Gegenpress'
  | 'Kontra Atak'
  | 'Topa Hakimiyet'
  | 'Katı Savunma';

export interface CoachProfile {
  id: string;
  realName: string;
  aliasName: string;
  /** null if free agent (boşta) */
  clubId: string | null;
  preferredFormation: string;
  tacticalStyle: CoachTacticalStyle;
  /** 0..100 */
  rating: number;
  weeklyWageMinor: bigint;
  buyoutFeeMinor: bigint;
  severanceFeeMinor: bigint;
}

export interface CoachModifiers {
  /** Fixed-point attack/tactics modifier (scale 10000) */
  tacticalBonusFp: number;
  /** Fixed-point training form gain multiplier bonus (scale 10000) */
  trainingBonusFp: number;
}

export function computeCoachModifiers(coach: CoachProfile | null): CoachModifiers {
  if (!coach) {
    return { tacticalBonusFp: -150, trainingBonusFp: -100 };
  }
  // Rating 50 -> 0 bonus, Rating 90 -> +400 tactical fp, +320 training fp
  const delta = coach.rating - 50;
  return {
    tacticalBonusFp: delta * 10,
    trainingBonusFp: delta * 8,
  };
}

/**
 * Balanced double-entry ledger for dismissing (firing) a club's current coach.
 * SUM(amountMinor) === 0n.
 */
export function buildCoachSeveranceLedgerEntries(
  clubId: string,
  severanceFeeMinor: bigint,
): LedgerEntryInput[] {
  if (severanceFeeMinor <= 0n) {
    throw new Error('Severance fee must be positive');
  }
  const entries: LedgerEntryInput[] = [
    { accountCode: `CLUB_CASH:${clubId}`, amountMinor: -severanceFeeMinor },
    { accountCode: 'EXPENSE:COACH_SEVERANCE', amountMinor: severanceFeeMinor },
  ];
  assertBalancedLedger(entries);
  return entries;
}

/**
 * Balanced double-entry ledger for hiring a free-agent (unemployed) coach.
 * SUM(amountMinor) === 0n.
 */
export function buildCoachSigningLedgerEntries(
  clubId: string,
  signingFeeMinor: bigint,
): LedgerEntryInput[] {
  if (signingFeeMinor <= 0n) {
    throw new Error('Signing fee must be positive');
  }
  const entries: LedgerEntryInput[] = [
    { accountCode: `CLUB_CASH:${clubId}`, amountMinor: -signingFeeMinor },
    { accountCode: 'EXPENSE:COACH_SIGNING', amountMinor: signingFeeMinor },
  ];
  assertBalancedLedger(entries);
  return entries;
}

/**
 * Balanced double-entry ledger for poaching a coach employed by a rival club.
 * Buyer pays buyoutFeeMinor to Seller. SUM(amountMinor) === 0n.
 */
export function buildCoachPoachingLedgerEntries(
  buyerClubId: string,
  sellerClubId: string,
  buyoutFeeMinor: bigint,
): LedgerEntryInput[] {
  if (buyoutFeeMinor <= 0n) {
    throw new Error('Buyout fee must be positive');
  }
  if (buyerClubId === sellerClubId) {
    throw new Error('Buyer and seller club must be different');
  }
  const entries: LedgerEntryInput[] = [
    { accountCode: `CLUB_CASH:${buyerClubId}`, amountMinor: -buyoutFeeMinor },
    { accountCode: `CLUB_CASH:${sellerClubId}`, amountMinor: buyoutFeeMinor },
  ];
  assertBalancedLedger(entries);
  return entries;
}

export interface FreeAgentCoachSeed {
  slug: string;
  realName: string;
  aliasName: string;
  preferredFormation: string;
  tacticalStyle: CoachTacticalStyle;
  rating: number;
  weeklyWageMinor: bigint;
  signingFeeMinor: bigint;
}

/** Era-appropriate pool of unemployed (boştaki) head coaches */
export const FREE_AGENT_COACH_POOL: readonly FreeAgentCoachSeed[] = [
  {
    slug: 'free-coach-01',
    realName: 'Ersun Yanal',
    aliasName: 'Teknik Direktör A',
    preferredFormation: '4-2-3-1',
    tacticalStyle: 'Gegenpress',
    rating: 81,
    weeklyWageMinor: 420_000n,
    signingFeeMinor: 1_200_000n,
  },
  {
    slug: 'free-coach-02',
    realName: 'Aykut Kocaman',
    aliasName: 'Teknik Direktör B',
    preferredFormation: '4-2-3-1',
    tacticalStyle: 'Topa Hakimiyet',
    rating: 80,
    weeklyWageMinor: 390_000n,
    signingFeeMinor: 1_000_000n,
  },
  {
    slug: 'free-coach-03',
    realName: 'Samet Aybaba',
    aliasName: 'Teknik Direktör C',
    preferredFormation: '4-4-2',
    tacticalStyle: 'Kontra Atak',
    rating: 76,
    weeklyWageMinor: 280_000n,
    signingFeeMinor: 750_000n,
  },
  {
    slug: 'free-coach-04',
    realName: 'Yılmaz Vural',
    aliasName: 'Teknik Direktör D',
    preferredFormation: '3-5-2',
    tacticalStyle: 'Kontra Atak',
    rating: 74,
    weeklyWageMinor: 220_000n,
    signingFeeMinor: 500_000n,
  },
  {
    slug: 'free-coach-05',
    realName: 'Christoph Daum',
    aliasName: 'Teknik Direktör E',
    preferredFormation: '4-3-3',
    tacticalStyle: 'Gegenpress',
    rating: 84,
    weeklyWageMinor: 520_000n,
    signingFeeMinor: 1_800_000n,
  },
  {
    slug: 'free-coach-06',
    realName: 'Rıza Çalımbay',
    aliasName: 'Teknik Direktör F',
    preferredFormation: '4-2-3-1',
    tacticalStyle: 'Katı Savunma',
    rating: 77,
    weeklyWageMinor: 300_000n,
    signingFeeMinor: 800_000n,
  },
];
