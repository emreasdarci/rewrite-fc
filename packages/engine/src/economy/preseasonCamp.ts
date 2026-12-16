import { FIXED_POINT_SCALE, createMulberry32, nextInt } from '../prng.js';

export interface InternationalMarketPlayer {
  id: string;
  realName: string;
  aliasName: string;
  nationality: string;
  clubName: string;
  position: 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
  overall: number;
  askingFeeMinor: bigint;
  weeklyWageMinor: bigint;
}

export const INTERNATIONAL_FOREIGN_MARKET: readonly InternationalMarketPlayer[] = [
  {
    id: 'intl-p01',
    realName: 'Lucas Veríssimo',
    aliasName: 'Yabancı Stoper #1',
    nationality: 'Brezilya',
    clubName: 'Santos FC',
    position: 'CB',
    overall: 79,
    askingFeeMinor: 42_000_000n,
    weeklyWageMinor: 280_000n,
  },
  {
    id: 'intl-p02',
    realName: 'Matías Zaracho',
    aliasName: 'Yabancı Orta Saha #2',
    nationality: 'Arjantin',
    clubName: 'Racing Club',
    position: 'CM',
    overall: 80,
    askingFeeMinor: 50_000_000n,
    weeklyWageMinor: 310_000n,
  },
  {
    id: 'intl-p03',
    realName: 'Davy Klaassen',
    aliasName: 'Yabancı Orta Saha #3',
    nationality: 'Hollanda',
    clubName: 'Ajax',
    position: 'CAM',
    overall: 81,
    askingFeeMinor: 55_000_000n,
    weeklyWageMinor: 360_000n,
  },
  {
    id: 'intl-p04',
    realName: 'Moussa Marega',
    aliasName: 'Yabancı Forvet #4',
    nationality: 'Mali',
    clubName: 'FC Porto',
    position: 'ST',
    overall: 80,
    askingFeeMinor: 48_000_000n,
    weeklyWageMinor: 340_000n,
  },
  {
    id: 'intl-p05',
    realName: 'Rafa Silva',
    aliasName: 'Yabancı Kanat #5',
    nationality: 'Portekiz',
    clubName: 'SC Braga',
    position: 'RW',
    overall: 82,
    askingFeeMinor: 64_000_000n,
    weeklyWageMinor: 420_000n,
  },
  {
    id: 'intl-p06',
    realName: 'Dominik Livaković',
    aliasName: 'Yabancı Kaleci #6',
    nationality: 'Hırvatistan',
    clubName: 'Dinamo Zagreb',
    position: 'GK',
    overall: 81,
    askingFeeMinor: 52_000_000n,
    weeklyWageMinor: 320_000n,
  },
  {
    id: 'intl-p07',
    realName: 'Jonas Hector',
    aliasName: 'Yabancı Sol Bek #7',
    nationality: 'Almanya',
    clubName: '1. FC Köln',
    position: 'LB',
    overall: 78,
    askingFeeMinor: 34_000_000n,
    weeklyWageMinor: 250_000n,
  },
  {
    id: 'intl-p08',
    realName: 'Ismaïla Sarr',
    aliasName: 'Yabancı Kanat #8',
    nationality: 'Senegal',
    clubName: 'FC Metz',
    position: 'LW',
    overall: 79,
    askingFeeMinor: 44_000_000n,
    weeklyWageMinor: 290_000n,
  },
  {
    id: 'intl-p09',
    realName: 'Wilfred Ndidi',
    aliasName: 'Yabancı Ön Libero #9',
    nationality: 'Nijerya',
    clubName: 'KRC Genk',
    position: 'CDM',
    overall: 80,
    askingFeeMinor: 49_000_000n,
    weeklyWageMinor: 315_000n,
  },
  {
    id: 'intl-p10',
    realName: 'Léo Dubois',
    aliasName: 'Yabancı Sağ Bek #10',
    nationality: 'Fransa',
    clubName: 'FC Nantes',
    position: 'RB',
    overall: 77,
    askingFeeMinor: 30_000_000n,
    weeklyWageMinor: 240_000n,
  },
];

export interface FriendlyOpponent {
  id: string;
  name: string;
  scope: 'ULUSAL' | 'ULUSLARARASI';
  country: string;
  strength: number;
  primaryColor: string;
  secondaryColor: string;
}

export const FRIENDLY_OPPONENTS: readonly FriendlyOpponent[] = [
  {
    id: 'fr-nat-1',
    name: 'Anadolu Seçme XI',
    scope: 'ULUSAL',
    country: 'Türkiye',
    strength: 70,
    primaryColor: '#DC2626',
    secondaryColor: '#F8FAFC',
  },
  {
    id: 'fr-nat-2',
    name: '1. Lig Şampiyonu',
    scope: 'ULUSAL',
    country: 'Türkiye',
    strength: 73,
    primaryColor: '#0284C7',
    secondaryColor: '#F8FAFC',
  },
  {
    id: 'fr-nat-3',
    name: 'Süper Lig Hazırlık Rakibi',
    scope: 'ULUSAL',
    country: 'Türkiye',
    strength: 76,
    primaryColor: '#059669',
    secondaryColor: '#F8FAFC',
  },
  {
    id: 'fr-intl-1',
    name: 'FC Porto',
    scope: 'ULUSLARARASI',
    country: 'Portekiz',
    strength: 82,
    primaryColor: '#1D4ED8',
    secondaryColor: '#FFFFFF',
  },
  {
    id: 'fr-intl-2',
    name: 'Ajax Amsterdam',
    scope: 'ULUSLARARASI',
    country: 'Hollanda',
    strength: 81,
    primaryColor: '#FFFFFF',
    secondaryColor: '#DC2626',
  },
  {
    id: 'fr-intl-3',
    name: 'Shakhtar Donetsk',
    scope: 'ULUSLARARASI',
    country: 'Ukrayna',
    strength: 79,
    primaryColor: '#EA580C',
    secondaryColor: '#111827',
  },
  {
    id: 'fr-intl-4',
    name: 'Eintracht Frankfurt',
    scope: 'ULUSLARARASI',
    country: 'Almanya',
    strength: 80,
    primaryColor: '#111827',
    secondaryColor: '#DC2626',
  },
  {
    id: 'fr-intl-5',
    name: 'Olympiacos',
    scope: 'ULUSLARARASI',
    country: 'Yunanistan',
    strength: 78,
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
  },
];

export type DelayedOfferDecision = 'ACCEPTED' | 'COUNTER_OFFER' | 'REJECTED';

export interface ResolveDelayedOfferInput {
  offeredFeeMinor: bigint;
  askingFeeMinor: bigint;
  seed: number;
}

export interface ResolveDelayedOfferResult {
  decision: DelayedOfferDecision;
  counterFeeMinor?: bigint;
  responseMessageTr: string;
}

/**
 * Pure deterministic resolver for delayed transfer offers (evaluated when advancing camp days).
 */
export function resolveDelayedTransferOffer(
  input: ResolveDelayedOfferInput,
): ResolveDelayedOfferResult {
  const rng = createMulberry32(input.seed);
  // Ratio in fixed-point (10000 = 100% of asking fee)
  const ratioFp =
    input.askingFeeMinor > 0n
      ? Number((input.offeredFeeMinor * BigInt(FIXED_POINT_SCALE)) / input.askingFeeMinor)
      : FIXED_POINT_SCALE;

  const roll = nextInt(rng, FIXED_POINT_SCALE);

  if (ratioFp >= 10_000) {
    // At or above asking fee: 85% accepted, 15% minor counter-offer
    if (roll < 8500) {
      return {
        decision: 'ACCEPTED',
        responseMessageTr: 'Kulüp teklifinizi kabul etti! İmza törenine geçebilirsiniz.',
      };
    }
    const counter = (input.askingFeeMinor * 108n) / 100n;
    return {
      decision: 'COUNTER_OFFER',
      counterFeeMinor: counter,
      responseMessageTr: 'Kulüp ufak bir artışla karşı teklif sundu.',
    };
  }

  if (ratioFp >= 8500) {
    if (roll < 4500) {
      return {
        decision: 'ACCEPTED',
        responseMessageTr: 'Pazarlık olumlu sonuçlandı! Kulüp teklifinizi kabul etti.',
      };
    }
    if (roll < 8500) {
      const counter = (input.askingFeeMinor * 102n) / 100n;
      return {
        decision: 'COUNTER_OFFER',
        counterFeeMinor: counter,
        responseMessageTr: 'Kulüp bonservis bedelinde artış talep etti.',
      };
    }
  }

  return {
    decision: 'REJECTED',
    responseMessageTr: 'Teklif yetersiz bulundu ve reddedildi. Rezerve bütçe iade edildi.',
  };
}
