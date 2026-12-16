import { useSyncExternalStore } from 'react';
import { getSeasonData, type KeyPlayer } from '@rewrite-fc/engine';

export interface WindowDepartureCandidate {
  id: string;
  player: KeyPlayer;
  plannedDestination: string;
  transferType: 'SATIŞ' | 'KİRALIK';
  plannedFeeMinor: bigint;
  decision: 'PENDING_EXIT' | 'KEPT_IN_SQUAD' | 'CONFIRMED_EXIT';
}

export interface IncomingPlayerOffer {
  id: string;
  playerKey: string;
  playerName: string;
  position: string;
  overall: number;
  isForeign: boolean;
  buyingClubName: string;
  offeredFeeMinor: bigint;
  receivedOnDay: number;
  status: 'OPEN' | 'ACCEPTED' | 'REJECTED';
  negotiated: boolean;
  noteTr: string;
}

export interface ClubTransferWindowState {
  key: string;
  departures: WindowDepartureCandidate[];
  incomingOffers: IncomingPlayerOffer[];
  signedPlayers: KeyPlayer[];
  soldPlayerKeys: string[];
  extraCashMinor: bigint;
}

const DEPARTURE_DESTINATIONS = [
  { club: 'Genoa CFC', type: 'KİRALIK' as const, feeM: 12 },
  { club: 'Real Betis', type: 'SATIŞ' as const, feeM: 28 },
  { club: 'Kayserispor', type: 'KİRALIK' as const, feeM: 6 },
  { club: 'SC Freiburg', type: 'SATIŞ' as const, feeM: 22 },
  { club: 'Bursaspor', type: 'SATIŞ' as const, feeM: 15 },
] as const;

const BUYING_CLUBS = [
  'Sevilla FC',
  'Borussia Dortmund',
  'SS Lazio',
  'Olympique Lyon',
  'AFC Ajax',
  'SL Benfica',
  'Atletico Madrid',
] as const;

const ROTATION_NAMES: ReadonlyArray<{
  name: string;
  pos: string;
  isForeign: boolean;
  ovrOffset: number;
}> = [
  { name: 'Emre Çolak', pos: 'CAM', isForeign: false, ovrOffset: -3 },
  { name: 'Serkan Balcı', pos: 'RB', isForeign: false, ovrOffset: -2 },
  { name: 'Aydın Yılmaz', pos: 'RW', isForeign: false, ovrOffset: -4 },
  { name: 'Rodrigo Tello', pos: 'LM', isForeign: true, ovrOffset: -1 },
  { name: 'Özer Hurmacı', pos: 'CM', isForeign: false, ovrOffset: -3 },
];

const storeMap = new Map<string, ClubTransferWindowState>();
const listeners = new Set<() => void>();

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function initClubState(seasonKey: string, clubSourceKey: string): ClubTransferWindowState {
  const key = `${seasonKey}::${clubSourceKey}`;
  const season = getSeasonData(seasonKey);
  const club =
    season.clubs.find((c) => c.sourceKey === clubSourceKey) ?? season.clubs[0]!;
  const baseStr = club.squadGenerationPolicy.calibratedTeamStrength;
  const seed = hashSeed(key);

  const departures: WindowDepartureCandidate[] = ROTATION_NAMES.slice(0, 4).map(
    (tpl, idx) => {
      const dest = DEPARTURE_DESTINATIONS[(seed + idx) % DEPARTURE_DESTINATIONS.length]!;
      const ovr = Math.max(66, Math.min(82, baseStr + tpl.ovrOffset));
      return {
        id: `dep-${club.sourceKey}-${idx + 1}`,
        player: {
          sourceKey: `${club.sourceKey}-dep-${idx + 1}`,
          realName: tpl.name,
          aliasName: `${tpl.name} (${seasonKey})`,
          position: tpl.pos,
          overall: ovr,
          isForeign: tpl.isForeign,
          verifiedCore: false,
        },
        plannedDestination: dest.club,
        transferType: dest.type,
        plannedFeeMinor: BigInt(dest.feeM * 1_000_000),
        decision: 'PENDING_EXIT',
      };
    },
  );

  // Seed 2 immediate incoming offers on Day 1 for the user's own players
  const incomingOffers: IncomingPlayerOffer[] = club.keyPlayers
    .slice(0, 2)
    .map((p, idx) => {
      const buyer = BUYING_CLUBS[(seed + idx * 3) % BUYING_CLUBS.length]!;
      const feeM = Math.max(18, (p.overall - 66) * 4 + 12);
      return {
        id: `inc-${club.sourceKey}-d1-${idx + 1}`,
        playerKey: p.sourceKey,
        playerName: p.realName,
        position: p.position,
        overall: p.overall,
        isForeign: p.isForeign,
        buyingClubName: buyer,
        offeredFeeMinor: BigInt(feeM * 1_000_000),
        receivedOnDay: 1,
        status: 'OPEN',
        negotiated: false,
        noteTr: `${buyer}, ${p.realName} için resmi bonservis teklifi iletti.`,
      };
    });

  return {
    key,
    departures,
    incomingOffers,
    signedPlayers: [],
    soldPlayerKeys: [],
    extraCashMinor: 0n,
  };
}

export function getClubTransferState(
  seasonKey: string,
  clubSourceKey: string,
): ClubTransferWindowState {
  const key = `${seasonKey}::${clubSourceKey}`;
  const existing = storeMap.get(key);
  if (existing) return existing;
  const created = initClubState(seasonKey, clubSourceKey);
  storeMap.set(key, created);
  return created;
}

export function useClubTransferState(
  seasonKey: string,
  clubSourceKey: string,
): ClubTransferWindowState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => getClubTransferState(seasonKey, clubSourceKey),
    () => getClubTransferState(seasonKey, clubSourceKey),
  );
}

function updateState(
  seasonKey: string,
  clubSourceKey: string,
  updater: (prev: ClubTransferWindowState) => ClubTransferWindowState,
): void {
  const prev = getClubTransferState(seasonKey, clubSourceKey);
  const next = updater(prev);
  storeMap.set(prev.key, next);
  emitChange();
}

/** Keep a historically departing player in the active squad instead of sending them away */
export function keepDepartingPlayer(
  seasonKey: string,
  clubSourceKey: string,
  departureId: string,
): void {
  updateState(seasonKey, clubSourceKey, (prev) => ({
    ...prev,
    departures: prev.departures.map((d) =>
      d.id === departureId ? { ...d, decision: 'KEPT_IN_SQUAD' } : d,
    ),
  }));
}

/** Confirm sending a departing player away (receives planned transfer/loan fee) */
export function confirmDeparturePlayer(
  seasonKey: string,
  clubSourceKey: string,
  departureId: string,
): bigint {
  let gained = 0n;
  updateState(seasonKey, clubSourceKey, (prev) => {
    const target = prev.departures.find((d) => d.id === departureId);
    if (!target || target.decision === 'CONFIRMED_EXIT') return prev;
    gained = target.plannedFeeMinor;
    return {
      ...prev,
      extraCashMinor: prev.extraCashMinor + gained,
      departures: prev.departures.map((d) =>
        d.id === departureId ? { ...d, decision: 'CONFIRMED_EXIT' } : d,
      ),
    };
  });
  return gained;
}

/** Spawn a new incoming offer for one of our players as transfer window days advance */
export function maybeSpawnIncomingOffer(
  seasonKey: string,
  clubSourceKey: string,
  campDay: number,
): IncomingPlayerOffer | null {
  const season = getSeasonData(seasonKey);
  const club =
    season.clubs.find((c) => c.sourceKey === clubSourceKey) ?? season.clubs[0]!;
  const prev = getClubTransferState(seasonKey, clubSourceKey);

  const alreadyTargeted = new Set([
    ...prev.incomingOffers.map((o) => o.playerKey),
    ...prev.soldPlayerKeys,
  ]);
  const candidate = club.keyPlayers.find((p) => !alreadyTargeted.has(p.sourceKey));
  if (!candidate) return null;

  const seed = hashSeed(`${seasonKey}-${clubSourceKey}-${campDay}`);
  const buyer = BUYING_CLUBS[seed % BUYING_CLUBS.length]!;
  const feeM = Math.max(16, (candidate.overall - 66) * 4 + 10 + (seed % 9));
  const offer: IncomingPlayerOffer = {
    id: `inc-${club.sourceKey}-d${campDay}`,
    playerKey: candidate.sourceKey,
    playerName: candidate.realName,
    position: candidate.position,
    overall: candidate.overall,
    isForeign: candidate.isForeign,
    buyingClubName: buyer,
    offeredFeeMinor: BigInt(feeM * 1_000_000),
    receivedOnDay: campDay,
    status: 'OPEN',
    negotiated: false,
    noteTr: `Gün ${campDay}: ${buyer}, ${candidate.realName} için resmi teklif sundu!`,
  };

  updateState(seasonKey, clubSourceKey, (s) => ({
    ...s,
    incomingOffers: [offer, ...s.incomingOffers],
  }));
  return offer;
}

/** Accept incoming offer -> sell player and credit transfer fee */
export function acceptIncomingOffer(
  seasonKey: string,
  clubSourceKey: string,
  offerId: string,
): bigint {
  let gained = 0n;
  updateState(seasonKey, clubSourceKey, (prev) => {
    const target = prev.incomingOffers.find((o) => o.id === offerId);
    if (!target || target.status !== 'OPEN') return prev;
    gained = target.offeredFeeMinor;
    return {
      ...prev,
      extraCashMinor: prev.extraCashMinor + gained,
      soldPlayerKeys: prev.soldPlayerKeys.includes(target.playerKey)
        ? prev.soldPlayerKeys
        : [...prev.soldPlayerKeys, target.playerKey],
      incomingOffers: prev.incomingOffers.map((o) =>
        o.id === offerId
          ? {
              ...o,
              status: 'ACCEPTED',
              noteTr: `${o.playerName}, ${o.buyingClubName} kulübüne satıldı.`,
            }
          : o,
      ),
    };
  });
  return gained;
}

/** Reject incoming offer -> keep player */
export function rejectIncomingOffer(
  seasonKey: string,
  clubSourceKey: string,
  offerId: string,
): void {
  updateState(seasonKey, clubSourceKey, (prev) => ({
    ...prev,
    incomingOffers: prev.incomingOffers.map((o) =>
      o.id === offerId
        ? {
            ...o,
            status: 'REJECTED',
            noteTr: `Teklif reddedildi. ${o.playerName} takımda tutuldu.`,
          }
        : o,
    ),
  }));
}

/** Counter-negotiate incoming offer (+20% fee request) */
export function negotiateIncomingOffer(
  seasonKey: string,
  clubSourceKey: string,
  offerId: string,
): string {
  let msg = '';
  updateState(seasonKey, clubSourceKey, (prev) => ({
    ...prev,
    incomingOffers: prev.incomingOffers.map((o) => {
      if (o.id !== offerId || o.status !== 'OPEN' || o.negotiated) return o;
      const seed = hashSeed(o.id);
      const raised = (o.offeredFeeMinor * 120n) / 100n;
      if (seed % 3 !== 0) {
        msg = `${o.buyingClubName} +%20 artışı kabul etti! Yeni teklif masada.`;
        return {
          ...o,
          offeredFeeMinor: raised,
          negotiated: true,
          noteTr: msg,
        };
      }
      msg = `${o.buyingClubName} +%20 talebi yüksek bulup masadan kalktı.`;
      return {
        ...o,
        status: 'REJECTED',
        negotiated: true,
        noteTr: msg,
      };
    }),
  }));
  return msg;
}

/** Register a newly signed player into the active wider squad */
export function addSignedPlayerToSquad(
  seasonKey: string,
  clubSourceKey: string,
  player: KeyPlayer,
): void {
  updateState(seasonKey, clubSourceKey, (prev) => {
    if (prev.signedPlayers.some((p) => p.sourceKey === player.sourceKey)) {
      return prev;
    }
    return {
      ...prev,
      signedPlayers: [player, ...prev.signedPlayers],
    };
  });
}
