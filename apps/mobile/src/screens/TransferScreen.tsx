import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  FREE_AGENT_COACH_POOL,
  FRIENDLY_OPPONENTS,
  INTERNATIONAL_FOREIGN_MARKET,
  generateScoutReport,
  getRefereeArchetype,
  getSeasonData,
  resolveDelayedTransferOffer,
  simulateMatch,
  type FriendlyOpponent,
  type MatchPlayerInput,
} from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import {
  SigningCeremonyModal,
  type SigningCandidate,
} from '../components/SigningCeremonyModal';
import {
  acceptIncomingOffer,
  addSignedPlayerToSquad,
  confirmDeparturePlayer,
  keepDepartingPlayer,
  maybeSpawnIncomingOffer,
  negotiateIncomingOffer,
  rejectIncomingOffer,
  useClubTransferState,
} from '../store/squadTransferStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface TransferScreenProps {
  seasonKey?: string;
  selectedClubSourceKey?: string;
  isPreSeasonEntry?: boolean;
  onProceedToClub?: () => void;
}

type SubTab = 'players' | 'offers' | 'camp' | 'coaches';
type PositionFilter = 'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD';
type OriginFilter = 'ALL' | 'DOMESTIC' | 'FOREIGN';

interface PendingTransferOffer {
  id: string;
  playerKey: string;
  playerName: string;
  position: string;
  overall: number;
  nationality: string;
  fromClubName: string;
  offeredFeeMinor: bigint;
  askingFeeMinor: bigint;
  weeklyWageMinor: bigint;
  resolveOnDay: number;
  status: 'PENDING' | 'ACCEPTED' | 'COUNTER_OFFER' | 'REJECTED' | 'SIGNED';
  counterFeeMinor?: bigint;
  messageTr: string;
  signedNumber?: number;
}

interface FriendlyResultRecord {
  id: string;
  day: number;
  opponentName: string;
  scope: 'ULUSAL' | 'ULUSLARARASI';
  homeGoals: number;
  awayGoals: number;
}

const TOTAL_WINDOW_DAYS = 14;

function mapPosGroup(pos: string): Exclude<PositionFilter, 'ALL'> {
  const u = pos.toUpperCase();
  if (u === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'DEF'].includes(u)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(u)) return 'MID';
  return 'FWD';
}

function formatEurM(minor: bigint): string {
  const millions = Number(minor) / 10_000_000;
  return `${millions.toFixed(1)}M €`;
}

function buildFriendlyXI(prefix: string, avgOverall: number): MatchPlayerInput[] {
  const roles: readonly MatchPlayerInput['position'][] = [
    'GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD',
  ];
  return roles.map((position, i) => ({
    id: `${prefix}-${i + 1}`,
    name: `${prefix} #${i + 1}`,
    position,
    overall: avgOverall,
    isForeign: i % 3 === 0,
  }));
}

export function TransferScreen({
  seasonKey = '2010-11',
  selectedClubSourceKey,
  isPreSeasonEntry = false,
  onProceedToClub,
}: TransferScreenProps): React.JSX.Element {
  const season = getSeasonData(seasonKey);
  const myClub =
    season.clubs.find((c) => c.sourceKey === selectedClubSourceKey) ??
    season.clubs[0]!;
  const clubTransferState = useClubTransferState(seasonKey, myClub.sourceKey);

  // 14-Day Transfer Window & Pre-Season Camp Clock
  const [campDay, setCampDay] = useState<number>(1);
  const [subTab, setSubTab] = useState<SubTab>('players');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('ALL');
  const [posFilter, setPosFilter] = useState<PositionFilter>('ALL');

  // Financials
  const [cashMinor, setCashMinor] = useState<bigint>(BigInt(myClub.budgetMinor));
  const [reservationsMinor, setReservationsMinor] = useState<bigint>(0n);
  const [wageLimitMinor] = useState<bigint>(BigInt(myClub.wageLimitMinor));

  // Delayed offers & Signing Ceremony
  const [offers, setOffers] = useState<PendingTransferOffer[]>([]);
  const [offerModalTarget, setOfferModalTarget] = useState<{
    playerKey: string;
    playerName: string;
    position: string;
    overall: number;
    nationality: string;
    clubName: string;
    askingFeeMinor: bigint;
    weeklyWageMinor: bigint;
  } | null>(null);
  const [signingOffer, setSigningOffer] = useState<PendingTransferOffer | null>(null);

  // Camp training & Friendlies
  const [trainedToday, setTrainedToday] = useState<boolean>(false);
  const [campSharpness, setCampSharpness] = useState<number>(62);
  const [campFatigue, setCampFatigue] = useState<number>(24);
  const [friendlyScope, setFriendlyScope] = useState<'ULUSAL' | 'ULUSLARARASI'>('ULUSLARARASI');
  const [friendlyHistory, setFriendlyHistory] = useState<FriendlyResultRecord[]>([]);
  const [dayBanner, setDayBanner] = useState<string | null>(null);

  // Coaches
  const [activeCoachName, setActiveCoachName] = useState<string | null>(
    myClub.manager ?? `${myClub.realName} Teknik Direktörü`,
  );
  const [activeCoachStyle, setActiveCoachStyle] = useState<string>('Gegenpress • 4-2-3-1');
  const [coachBanner, setCoachBanner] = useState<string | null>(null);

  const totalCashMinor = cashMinor + clubTransferState.extraCashMinor;
  const availableBudgetMinor =
    totalCashMinor > reservationsMinor ? totalCashMinor - reservationsMinor : 0n;

  // Combined Transferable Pool: League players + International Foreign Market
  const transferablePlayers = useMemo(() => {
    const domesticPool = season.clubs
      .filter((c) => c.sourceKey !== myClub.sourceKey)
      .slice(0, 6)
      .flatMap((club, cIdx) =>
        club.keyPlayers.slice(0, 2).map((player, pIdx) => {
          const scout = generateScoutReport({
            playerId: player.sourceKey,
            trueOverall: player.overall,
            truePotential: Math.min(95, player.overall + 5),
            scoutLevel: 70,
            seed: 201011 + cIdx * 31 + pIdx * 7,
          });
          const feeMinor = BigInt(Math.max(8, 15 + (player.overall - 68) * 3) * 1_000_000);
          return {
            key: player.sourceKey,
            playerName: player.realName,
            clubName: club.realName,
            clubSourceKey: club.sourceKey,
            visuals: club.visuals,
            position: player.position,
            posGroup: mapPosGroup(player.position),
            overall: player.overall,
            isForeign: player.isForeign,
            nationality: player.isForeign ? 'Yabancı' : 'Türkiye',
            scout,
            askingFeeMinor: feeMinor,
            weeklyWageMinor: BigInt(player.overall) * 3_500n,
          };
        }),
      );

    const internationalPool = INTERNATIONAL_FOREIGN_MARKET.map((intl, idx) => {
      const scout = generateScoutReport({
        playerId: intl.id,
        trueOverall: intl.overall,
        truePotential: Math.min(96, intl.overall + 4),
        scoutLevel: 68,
        seed: 9090 + idx * 17,
      });
      return {
        key: intl.id,
        playerName: intl.realName,
        clubName: `${intl.clubName} (${intl.nationality})`,
        clubSourceKey: undefined as string | undefined,
        visuals: {
          badgeType: 'color_shield_only' as const,
          primaryColor: '#1E3A8A',
          secondaryColor: '#D4AF37',
          pattern: 'sash' as const,
        },
        position: intl.position,
        posGroup: mapPosGroup(intl.position),
        overall: intl.overall,
        isForeign: true,
        nationality: intl.nationality,
        scout,
        askingFeeMinor: intl.askingFeeMinor,
        weeklyWageMinor: intl.weeklyWageMinor,
      };
    });

    return [...internationalPool, ...domesticPool];
  }, [myClub.sourceKey, season.clubs]);

  const filteredPlayers = transferablePlayers.filter((item) => {
    if (originFilter === 'DOMESTIC' && item.isForeign) return false;
    if (originFilter === 'FOREIGN' && !item.isForeign) return false;
    if (posFilter !== 'ALL' && item.posGroup !== posFilter) return false;
    return true;
  });

  const rivalCoaches = useMemo(() => {
    return season.clubs
      .filter((c) => c.sourceKey !== myClub.sourceKey && c.manager)
      .slice(0, 5)
      .map((club, idx) => ({
        id: `rival-coach-${club.sourceKey}`,
        name: club.manager!,
        clubName: club.realName,
        clubSourceKey: club.sourceKey,
        visuals: club.visuals,
        rating: Math.min(90, club.reputation - 2),
        style: idx % 2 === 0 ? 'Topa Hakimiyet • 4-3-3' : 'Kontra Atak • 4-2-3-1',
        buyoutMinor: BigInt((25 + idx * 5) * 1_000_000),
      }));
  }, [myClub.sourceKey, season.clubs]);

  const advanceCampDay = (): void => {
    if (campDay >= TOTAL_WINDOW_DAYS) {
      setDayBanner('Yaz Transfer Dönemi sona erdi! Artık lige geçebilirsin.');
      return;
    }
    const nextDay = campDay + 1;
    setCampDay(nextDay);
    setTrainedToday(false);
    setCampFatigue((f) => Math.max(12, f - 6));

    // Resolve any pending transfer offers whose response arrives on nextDay
    let resolvedCount = 0;
    let refundedMinor = 0n;

    setOffers((prev) =>
      prev.map((o, idx) => {
        if (o.status !== 'PENDING' || o.resolveOnDay > nextDay) return o;
        resolvedCount += 1;
        const outcome = resolveDelayedTransferOffer({
          offeredFeeMinor: o.offeredFeeMinor,
          askingFeeMinor: o.askingFeeMinor,
          seed: 7000 + nextDay * 43 + idx * 17,
        });
        if (outcome.decision === 'REJECTED') {
          refundedMinor += o.offeredFeeMinor;
        }
        return {
          ...o,
          status: outcome.decision,
          counterFeeMinor: outcome.counterFeeMinor,
          messageTr: outcome.responseMessageTr,
        };
      }),
    );

    if (refundedMinor > 0n) {
      setReservationsMinor((r) => (r >= refundedMinor ? r - refundedMinor : 0n));
    }

    // Every 2nd day in the window, a rival or European club may submit an incoming offer for one of our players
    let incomingOfferNote = '';
    if (nextDay % 2 === 0) {
      const spawned = maybeSpawnIncomingOffer(seasonKey, myClub.sourceKey, nextDay);
      if (spawned) {
        incomingOfferNote = ` Ayrıca ${spawned.buyingClubName}, ${spawned.playerName} için teklif gönderdi!`;
      }
    }

    setDayBanner(
      resolvedCount > 0
        ? `Gün ${nextDay}: ${resolvedCount} transfer teklifine yanıt geldi!${incomingOfferNote}`
        : `Gün ${nextDay}: Kamp devam ediyor.${incomingOfferNote || ' Yeni idman veya hazırlık maçı planlayabilirsin.'}`,
    );
  };

  const runCampTraining = (label: string, sharpnessGain: number, fatigueDelta: number): void => {
    if (trainedToday) {
      setDayBanner('Bugünkü kamp idmanı tamamlandı. Yeni idman için günü ilerlet.');
      return;
    }
    setTrainedToday(true);
    setCampSharpness((s) => Math.min(100, s + sharpnessGain));
    setCampFatigue((f) => Math.max(10, Math.min(95, f + fatigueDelta)));
    setDayBanner(`Gün ${campDay} İdmanı (${label}) tamamlandı! Maç keskinliği +${sharpnessGain}%.`);
  };

  const playFriendlyMatch = (opp: FriendlyOpponent): void => {
    const sim = simulateMatch({
      seed: 55000 + campDay * 101 + opp.strength * 7,
      varEnabled: false,
      referee: getRefereeArchetype('ref-02'),
      home: {
        teamId: myClub.sourceKey,
        name: myClub.realName,
        startingXI: buildFriendlyXI(
          myClub.sourceKey,
          myClub.squadGenerationPolicy.calibratedTeamStrength,
        ),
        bench: [],
        tactics: {
          press: 5800,
          tempo: 5600,
          width: 5200,
          defensiveLine: 5000,
          mentality: 'balanced',
        },
      },
      away: {
        teamId: opp.id,
        name: opp.name,
        startingXI: buildFriendlyXI(opp.id, opp.strength),
        bench: [],
        tactics: {
          press: 5200,
          tempo: 5200,
          width: 5000,
          defensiveLine: 5000,
          mentality: 'balanced',
        },
      },
    });

    setFriendlyHistory((prev) => [
      {
        id: `fr-${campDay}-${prev.length + 1}`,
        day: campDay,
        opponentName: opp.name,
        scope: opp.scope,
        homeGoals: sim.homeGoals,
        awayGoals: sim.awayGoals,
      },
      ...prev,
    ]);
    setCampSharpness((s) => Math.min(100, s + 8));
    setCampFatigue((f) => Math.min(95, f + 14));
    setDayBanner(
      `Hazırlık Maçı Bitti: ${myClub.realName} ${sim.homeGoals} - ${sim.awayGoals} ${opp.name}!`,
    );
  };

  const openIncomingCount = clubTransferState.incomingOffers.filter(
    (o) => o.status === 'OPEN',
  ).length;
  const pendingOrActionableCount =
    openIncomingCount +
    offers.filter(
      (o) => o.status === 'PENDING' || o.status === 'ACCEPTED' || o.status === 'COUNTER_OFFER',
    ).length;

  const signingCandidate: SigningCandidate | null = signingOffer
    ? {
        id: signingOffer.id,
        playerName: signingOffer.playerName,
        position: signingOffer.position,
        overall: signingOffer.overall,
        nationality: signingOffer.nationality,
        feeText: formatEurM(signingOffer.counterFeeMinor ?? signingOffer.offeredFeeMinor),
        wageText: `${(Number(signingOffer.weeklyWageMinor) / 1000).toFixed(0)}K €/hf`,
      }
    : null;

  const severanceFeeMinor = 15_000_000n;

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      stickyHeaderIndices={[0]}
      showsVerticalScrollIndicator={false}
    >
      {/* Sticky Transfer Window & Camp Header */}
      <View style={styles.stickyFinance}>
        <View style={styles.financeTop}>
          <View style={styles.windowBadge}>
            <View style={styles.liveDot} />
            <Text style={[styles.windowText, TABULAR_NUMS]}>
              TRANSFER DÖNEMİ • GÜN {campDay}/{TOTAL_WINDOW_DAYS}
            </Text>
          </View>
          <View style={styles.topActions}>
            <Pressable style={styles.advanceBtn} onPress={advanceCampDay}>
              <Text style={styles.advanceBtnText}>+1 GÜN</Text>
            </Pressable>
            {isPreSeasonEntry && onProceedToClub && (
              <Pressable style={styles.proceedBtn} onPress={onProceedToClub}>
                <Text style={styles.proceedBtnText}>Lige Geç →</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.financeRow}>
          <View style={styles.financeBox}>
            <Text style={styles.financeLabel}>KULLANILABİLİR BÜTÇE</Text>
            <Text style={[styles.financeVal, TABULAR_NUMS, { color: TOKENS.colors.emerald }]}>
              {formatEurM(availableBudgetMinor)}
            </Text>
          </View>
          <View style={styles.financeBox}>
            <Text style={styles.financeLabel}>KALAN MAAŞ LİMİTİ</Text>
            <Text style={[styles.financeVal, TABULAR_NUMS]}>
              {formatEurM(wageLimitMinor)}
            </Text>
          </View>
        </View>

        {/* 4 Sub-Tabs */}
        <View style={styles.subTabRow}>
          {(
            [
              { key: 'players', label: 'Futbolcular' },
              {
                key: 'offers',
                label:
                  pendingOrActionableCount > 0
                    ? `Teklifler (${pendingOrActionableCount})`
                    : 'Teklifler',
              },
              { key: 'camp', label: 'Kamp & Maç' },
              { key: 'coaches', label: 'TD' },
            ] as const
          ).map((t) => {
            const active = subTab === t.key;
            return (
              <Pressable
                key={t.key}
                style={[styles.subTabBtn, active && styles.subTabActive]}
                onPress={() => setSubTab(t.key)}
              >
                <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {dayBanner !== null && (
        <View style={styles.dayToast}>
          <Text style={styles.dayToastText}>{dayBanner}</Text>
        </View>
      )}

      {/* TAB 1: FUTBOLCULAR (YERLİ + ULUSLARARASI YABANCI) */}
      {subTab === 'players' && (
        <View style={styles.bodySection}>
          <View style={styles.filterRow}>
            {(
              [
                { key: 'ALL', label: 'Tümü' },
                { key: 'FOREIGN', label: 'Yabancı / Uluslararası' },
                { key: 'DOMESTIC', label: 'Yerli' },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.key}
                style={[
                  styles.filterChip,
                  originFilter === opt.key && styles.filterChipActive,
                ]}
                onPress={() => setOriginFilter(opt.key)}
              >
                <Text
                  style={[
                    styles.filterText,
                    originFilter === opt.key && styles.filterTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.filterRow}>
            {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
              <Pressable
                key={pos}
                style={[
                  styles.filterChip,
                  posFilter === pos && styles.filterChipActive,
                ]}
                onPress={() => setPosFilter(pos)}
              >
                <Text
                  style={[
                    styles.filterText,
                    posFilter === pos && styles.filterTextActive,
                  ]}
                >
                  {pos === 'ALL' ? 'Tüm Mevki' : pos}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.tableCard}>
            {filteredPlayers.map((item, idx) => {
              const existing = offers.find((o) => o.playerKey === item.key);
              return (
                <View
                  key={item.key}
                  style={[styles.row, idx > 0 && styles.rowBorder]}
                >
                  <View style={styles.playerCol}>
                    <ClubShield
                      sourceKey={item.clubSourceKey}
                      primaryColor={item.visuals.primaryColor}
                      secondaryColor={item.visuals.secondaryColor}
                      pattern={item.visuals.pattern}
                      size={28}
                    />
                    <View style={styles.playerTextCol}>
                      <View style={styles.nameRow}>
                        <Text style={styles.playerName} numberOfLines={1}>
                          {item.playerName}
                        </Text>
                        <Text
                          style={[
                            styles.natBadge,
                            {
                              color: item.isForeign
                                ? TOKENS.colors.gold
                                : TOKENS.colors.emerald,
                            },
                          ]}
                        >
                          {item.isForeign ? 'YAB' : 'YER'}
                        </Text>
                      </View>
                      <Text style={styles.clubSub} numberOfLines={1}>
                        {item.clubName} • {item.position} • OVR {item.overall}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.scoutCol}>
                    <Text style={[styles.scoutRange, TABULAR_NUMS]}>
                      {item.scout.overallMin}–{item.scout.overallMax}
                    </Text>
                    <Text style={[styles.feeText, TABULAR_NUMS]}>
                      {formatEurM(item.askingFeeMinor)}
                    </Text>
                  </View>

                  <Pressable
                    style={[styles.offerBtn, existing && styles.offerBtnSent]}
                    disabled={Boolean(existing)}
                    onPress={() =>
                      setOfferModalTarget({
                        playerKey: item.key,
                        playerName: item.playerName,
                        position: item.position,
                        overall: item.overall,
                        nationality: item.nationality,
                        clubName: item.clubName,
                        askingFeeMinor: item.askingFeeMinor,
                        weeklyWageMinor: item.weeklyWageMinor,
                      })
                    }
                  >
                    <Text
                      style={[
                        styles.offerBtnText,
                        existing && styles.offerBtnTextSent,
                      ]}
                    >
                      {existing ? 'TEKLİFTE' : 'TEKLİF YAP'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* TAB 2: GELEN TEKLİFLER, GÖNDERİLENLER & GİDEN TEKLİFLER */}
      {subTab === 'offers' && (
        <View style={styles.bodySection}>
          {/* Incoming Offers for OUR Players */}
          <Text style={styles.sectionLabel}>
            KENDİ OYUNCULARIMIZA GELEN TEKLİFLER ({openIncomingCount} AÇIK)
          </Text>
          <View style={styles.tableCard}>
            {clubTransferState.incomingOffers.map((inc, idx) => (
              <View
                key={inc.id}
                style={[styles.offerRowCard, idx > 0 && styles.rowBorder]}
              >
                <View style={styles.offerTop}>
                  <Text style={styles.playerName}>
                    {inc.playerName} ({inc.position} • OVR {inc.overall})
                  </Text>
                  <Text
                    style={[
                      styles.statusPill,
                      inc.status === 'ACCEPTED'
                        ? { color: TOKENS.colors.emerald }
                        : inc.status === 'REJECTED'
                          ? { color: TOKENS.colors.danger }
                          : { color: TOKENS.colors.gold },
                    ]}
                  >
                    {inc.status === 'OPEN'
                      ? 'YENİ TEKLİF'
                      : inc.status === 'ACCEPTED'
                        ? 'SATILDI'
                        : 'REDDEDİLDİ'}
                  </Text>
                </View>
                <Text style={styles.clubSub}>
                  Talip: {inc.buyingClubName} • Teklif: {formatEurM(inc.offeredFeeMinor)} • Gün {inc.receivedOnDay}
                </Text>
                <Text style={styles.offerMsg}>{inc.noteTr}</Text>

                {inc.status === 'OPEN' && (
                  <View style={styles.incomingActionRow}>
                    <Pressable
                      style={styles.incAcceptBtn}
                      onPress={() => {
                        const gained = acceptIncomingOffer(
                          seasonKey,
                          myClub.sourceKey,
                          inc.id,
                        );
                        setDayBanner(
                          `${inc.playerName}, ${inc.buyingClubName} kulübüne ${formatEurM(gained)} bedelle satıldı!`,
                        );
                      }}
                    >
                      <Text style={styles.incAcceptText}>KABUL ET (SAT)</Text>
                    </Pressable>
                    {!inc.negotiated && (
                      <Pressable
                        style={styles.incNegoBtn}
                        onPress={() => {
                          const msg = negotiateIncomingOffer(
                            seasonKey,
                            myClub.sourceKey,
                            inc.id,
                          );
                          if (msg) setDayBanner(msg);
                        }}
                      >
                        <Text style={styles.incNegoText}>+%20 İSTE</Text>
                      </Pressable>
                    )}
                    <Pressable
                      style={styles.incRejectBtn}
                      onPress={() => {
                        rejectIncomingOffer(seasonKey, myClub.sourceKey, inc.id);
                        setDayBanner(
                          `${inc.playerName} için gelen teklif reddedildi, oyuncu kadroda tutuldu.`,
                        );
                      }}
                    >
                      <Text style={styles.incRejectText}>REDDET</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Historical Window Departures — Keep or Send */}
          <Text style={[styles.sectionLabel, { marginTop: 8 }]}>
            DÖNEMDE GÖNDERİLECEK OYUNCULARIMIZ (GÖNDERME / TAKIMDA TUT)
          </Text>
          <View style={styles.tableCard}>
            {clubTransferState.departures.map((dep, idx) => (
              <View
                key={dep.id}
                style={[styles.offerRowCard, idx > 0 && styles.rowBorder]}
              >
                <View style={styles.offerTop}>
                  <Text style={styles.playerName}>
                    {dep.player.realName} ({dep.player.position} • OVR {dep.player.overall})
                  </Text>
                  <Text
                    style={[
                      styles.statusPill,
                      dep.decision === 'KEPT_IN_SQUAD'
                        ? { color: TOKENS.colors.emerald }
                        : dep.decision === 'CONFIRMED_EXIT'
                          ? { color: TOKENS.colors.textMuted }
                          : { color: TOKENS.colors.gold },
                    ]}
                  >
                    {dep.decision === 'PENDING_EXIT'
                      ? dep.transferType
                      : dep.decision === 'KEPT_IN_SQUAD'
                        ? 'TAKIMDA TUTULDU'
                        : 'GÖNDERİLDİ'}
                  </Text>
                </View>
                <Text style={styles.clubSub}>
                  Planlanan Kulüp: {dep.plannedDestination} • Bedel: {formatEurM(dep.plannedFeeMinor)}
                </Text>
                {dep.decision === 'PENDING_EXIT' && (
                  <View style={styles.incomingActionRow}>
                    <Pressable
                      style={styles.incAcceptBtn}
                      onPress={() => {
                        keepDepartingPlayer(seasonKey, myClub.sourceKey, dep.id);
                        setDayBanner(
                          `${dep.player.realName} gönderilmedi — geniş kadroda tutuldu!`,
                        );
                      }}
                    >
                      <Text style={styles.incAcceptText}>TAKIMDA TUT (GÖNDERME)</Text>
                    </Pressable>
                    <Pressable
                      style={styles.incRejectBtn}
                      onPress={() => {
                        const fee = confirmDeparturePlayer(
                          seasonKey,
                          myClub.sourceKey,
                          dep.id,
                        );
                        setDayBanner(
                          `${dep.player.realName}, ${dep.plannedDestination} kulübüne gönderildi (+${formatEurM(fee)}).`,
                        );
                      }}
                    >
                      <Text style={styles.incRejectText}>GÖNDER</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 8 }]}>
            GİDEN TEKLİFLERİMİZ (ALMAK İSTEDİKLERİMİZ • +1/+2 GÜN)
          </Text>
          {offers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Henüz transfer teklifi göndermedin. Futbolcular sekmesinden yerli veya uluslararası oyunculara teklif yap, ardından "+1 GÜN" ile kulüp cevabını al!
              </Text>
            </View>
          ) : (
            <View style={styles.tableCard}>
              {offers.map((o, idx) => (
                <View
                  key={o.id}
                  style={[styles.offerRowCard, idx > 0 && styles.rowBorder]}
                >
                  <View style={styles.offerTop}>
                    <Text style={styles.playerName}>
                      {o.playerName} ({o.position})
                    </Text>
                    <Text
                      style={[
                        styles.statusPill,
                        o.status === 'ACCEPTED' || o.status === 'SIGNED'
                          ? { color: TOKENS.colors.emerald }
                          : o.status === 'REJECTED'
                            ? { color: TOKENS.colors.danger }
                            : { color: TOKENS.colors.gold },
                      ]}
                    >
                      {o.status === 'PENDING'
                        ? `BEKLEMEDE (GÜN ${o.resolveOnDay})`
                        : o.status === 'ACCEPTED'
                          ? 'KABUL EDİLDİ'
                          : o.status === 'COUNTER_OFFER'
                            ? `KARŞI TEKLİF (${formatEurM(o.counterFeeMinor ?? o.offeredFeeMinor)})`
                            : o.status === 'SIGNED'
                              ? `İMZALANDI (#${o.signedNumber ?? 10})`
                              : 'REDDEDİLDİ'}
                    </Text>
                  </View>
                  <Text style={styles.clubSub}>{o.messageTr}</Text>

                  {(o.status === 'ACCEPTED' || o.status === 'COUNTER_OFFER') && (
                    <View style={styles.offerActions}>
                      <Pressable
                        style={styles.signCta}
                        onPress={() => setSigningOffer(o)}
                      >
                        <Text style={styles.signCtaText}>İMZA TÖRENİNE GEÇ ✍️</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* TAB 3: KAMP İDMANI & ULUSAL / ULUSLARARASI HAZIRLIK MAÇLARI */}
      {subTab === 'camp' && (
        <View style={styles.bodySection}>
          <View style={styles.campKpiRow}>
            <View style={styles.financeBox}>
              <Text style={styles.financeLabel}>MAÇ KESKİNLİĞİ</Text>
              <Text style={[styles.financeVal, TABULAR_NUMS, { color: TOKENS.colors.emerald }]}>
                %{campSharpness}
              </Text>
            </View>
            <View style={styles.financeBox}>
              <Text style={styles.financeLabel}>TAKIM YORGUNLUĞU</Text>
              <Text style={[styles.financeVal, TABULAR_NUMS, { color: TOKENS.colors.gold }]}>
                %{campFatigue}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>GÜNLÜK KAMP İDMANI (GÜN {campDay})</Text>
          <View style={styles.campGrid}>
            <Pressable
              style={[styles.campBtn, trainedToday && { opacity: 0.45 }]}
              onPress={() => runCampTraining('Kondisyon Kampı', 6, 12)}
            >
              <Text style={styles.campBtnTitle}>Kondisyon Kampı</Text>
              <Text style={styles.campBtnSub}>Keskinlik +6 • Yorgunluk +12</Text>
            </Pressable>
            <Pressable
              style={[styles.campBtn, trainedToday && { opacity: 0.45 }]}
              onPress={() => runCampTraining('Taktik Prova', 5, 7)}
            >
              <Text style={styles.campBtnTitle}>Taktik Prova</Text>
              <Text style={styles.campBtnSub}>Keskinlik +5 • Yorgunluk +7</Text>
            </Pressable>
            <Pressable
              style={[styles.campBtn, trainedToday && { opacity: 0.45 }]}
              onPress={() => runCampTraining('Duran Top', 4, 5)}
            >
              <Text style={styles.campBtnTitle}>Duran Top</Text>
              <Text style={styles.campBtnSub}>Keskinlik +4 • Yorgunluk +5</Text>
            </Pressable>
            <Pressable
              style={[styles.campBtn, trainedToday && { opacity: 0.45 }]}
              onPress={() => runCampTraining('Rejenerasyon', 1, -14)}
            >
              <Text style={styles.campBtnTitle}>Rejenerasyon</Text>
              <Text style={styles.campBtnSub}>Yorgunluk -14</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>HAZIRLIK MAÇI ORGANİZE ET</Text>
          <View style={styles.filterRow}>
            {(['ULUSLARARASI', 'ULUSAL'] as const).map((sc) => (
              <Pressable
                key={sc}
                style={[
                  styles.filterChip,
                  friendlyScope === sc && styles.filterChipActive,
                ]}
                onPress={() => setFriendlyScope(sc)}
              >
                <Text
                  style={[
                    styles.filterText,
                    friendlyScope === sc && styles.filterTextActive,
                  ]}
                >
                  {sc === 'ULUSLARARASI' ? 'Uluslararası Rakipler' : 'Ulusal Rakipler'}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.tableCard}>
            {FRIENDLY_OPPONENTS.filter((o) => o.scope === friendlyScope).map(
              (opp, idx) => (
                <View
                  key={opp.id}
                  style={[styles.row, idx > 0 && styles.rowBorder]}
                >
                  <ClubShield
                    primaryColor={opp.primaryColor}
                    secondaryColor={opp.secondaryColor}
                    pattern="halves"
                    size={28}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{opp.name}</Text>
                    <Text style={styles.clubSub}>
                      {opp.country} • Güç {opp.strength}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.offerBtn}
                    onPress={() => playFriendlyMatch(opp)}
                  >
                    <Text style={styles.offerBtnText}>MAÇ YAP</Text>
                  </Pressable>
                </View>
              ),
            )}
          </View>

          {friendlyHistory.length > 0 && (
            <View style={styles.tableCard}>
              {friendlyHistory.map((m, idx) => (
                <View key={m.id} style={[styles.row, idx > 0 && styles.rowBorder]}>
                  <Text style={[styles.clubSub, TABULAR_NUMS]}>Gün {m.day}</Text>
                  <Text style={[styles.playerName, { flex: 1 }]}>
                    {myClub.realName} {m.homeGoals} - {m.awayGoals} {m.opponentName}
                  </Text>
                  <Text style={styles.natBadge}>{m.scope}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* TAB 4: TEKNİK DİREKTÖRLER */}
      {subTab === 'coaches' && (
        <View style={styles.bodySection}>
          {coachBanner !== null && (
            <View style={styles.bannerInfo}>
              <Text style={styles.bannerInfoText}>{coachBanner}</Text>
            </View>
          )}

          <View style={styles.coachCard}>
            <Text style={styles.sectionLabel}>MEVCUT TEKNİK DİREKTÖR</Text>
            {activeCoachName ? (
              <View style={styles.coachRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.coachName}>{activeCoachName}</Text>
                  <Text style={styles.coachMeta}>{activeCoachStyle}</Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    Fesih Tazminatı: {formatEurM(severanceFeeMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.fireBtn}
                  onPress={() => {
                    if (availableBudgetMinor < severanceFeeMinor) {
                      setCoachBanner('Fesih tazminatı için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - severanceFeeMinor);
                    setCoachBanner(`${activeCoachName} ile sözleşme feshedildi.`);
                    setActiveCoachName(null);
                  }}
                >
                  <Text style={styles.fireBtnText}>GÖNDER (FESİH)</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.vacantText}>
                Teknik direktör koltuğu boş. Aşağıdan yeni bir hoca seçin.
              </Text>
            )}
          </View>

          <Text style={styles.sectionLabel}>BOŞTAKİ TEKNİK DİREKTÖRLER (SERBEST)</Text>
          <View style={styles.tableCard}>
            {FREE_AGENT_COACH_POOL.map((coach, idx) => (
              <View
                key={coach.slug}
                style={[styles.row, idx > 0 && styles.rowBorder]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>{coach.realName}</Text>
                  <Text style={styles.clubSub}>
                    {coach.tacticalStyle} • {coach.preferredFormation} • Reyting {coach.rating}
                  </Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    İmza: {formatEurM(coach.signingFeeMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.offerBtn}
                  onPress={() => {
                    if (activeCoachName) {
                      setCoachBanner('Önce mevcut teknik direktörü göndermelisiniz.');
                      return;
                    }
                    if (availableBudgetMinor < coach.signingFeeMinor) {
                      setCoachBanner('İmza bedeli için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - coach.signingFeeMinor);
                    setActiveCoachName(coach.realName);
                    setActiveCoachStyle(`${coach.tacticalStyle} • ${coach.preferredFormation}`);
                    setCoachBanner(`${coach.realName} takımın başına geçti!`);
                  }}
                >
                  <Text style={styles.offerBtnText}>İMZALA</Text>
                </Pressable>
              </View>
            ))}
          </View>

          <Text style={styles.sectionLabel}>BAŞKA TAKIMDAKİ TEKNİK DİREKTÖRLER (TAZMİNATLA)</Text>
          <View style={styles.tableCard}>
            {rivalCoaches.map((coach, idx) => (
              <View
                key={coach.id}
                style={[styles.row, idx > 0 && styles.rowBorder]}
              >
                <ClubShield
                  sourceKey={coach.clubSourceKey}
                  primaryColor={coach.visuals.primaryColor}
                  secondaryColor={coach.visuals.secondaryColor}
                  pattern={coach.visuals.pattern}
                  size={28}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>{coach.name}</Text>
                  <Text style={styles.clubSub}>
                    {coach.clubName} • {coach.style} • Reyting {coach.rating}
                  </Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    Çıkış Bedeli: {formatEurM(coach.buyoutMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.poachBtn}
                  onPress={() => {
                    if (activeCoachName) {
                      setCoachBanner('Önce mevcut teknik direktörü göndermelisiniz.');
                      return;
                    }
                    if (availableBudgetMinor < coach.buyoutMinor) {
                      setCoachBanner('Tazminat bedeli için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - coach.buyoutMinor);
                    setActiveCoachName(coach.name);
                    setActiveCoachStyle(coach.style);
                    setCoachBanner(
                      `${coach.name}, ${coach.clubName} kulübüne tazminat ödenerek transfer edildi!`,
                    );
                  }}
                >
                  <Text style={styles.poachBtnText}>TAZMİNATLA AL</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Submit Delayed Transfer Offer Modal */}
      <Modal visible={offerModalTarget !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionLabel}>RESMİ TRANSFER TEKLİFİ</Text>
            {offerModalTarget && (
              <>
                <Text style={styles.modalPlayer}>{offerModalTarget.playerName}</Text>
                <Text style={styles.clubSub}>
                  {offerModalTarget.clubName} • {offerModalTarget.position} • OVR {offerModalTarget.overall}
                </Text>
                <Text style={[styles.modalFee, TABULAR_NUMS]}>
                  Teklif Edilen Bonservis: {formatEurM(offerModalTarget.askingFeeMinor)}
                </Text>
                <Text style={styles.clubSub}>
                  Kulübün yanıtı 1–2 gün içinde "Teklifler" sekmesine düşecektir.
                </Text>
                <View style={styles.modalActions}>
                  <Pressable
                    style={styles.modalCancel}
                    onPress={() => setOfferModalTarget(null)}
                  >
                    <Text style={styles.modalCancelText}>VAZGEÇ</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalConfirm}
                    onPress={() => {
                      if (availableBudgetMinor >= offerModalTarget.askingFeeMinor) {
                        const delay = (offers.length % 2) + 1;
                        setReservationsMinor((r) => r + offerModalTarget.askingFeeMinor);
                        setOffers((prev) => [
                          {
                            id: `off-${prev.length + 1}`,
                            playerKey: offerModalTarget.playerKey,
                            playerName: offerModalTarget.playerName,
                            position: offerModalTarget.position,
                            overall: offerModalTarget.overall,
                            nationality: offerModalTarget.nationality,
                            fromClubName: offerModalTarget.clubName,
                            offeredFeeMinor: offerModalTarget.askingFeeMinor,
                            askingFeeMinor: offerModalTarget.askingFeeMinor,
                            weeklyWageMinor: offerModalTarget.weeklyWageMinor,
                            resolveOnDay: Math.min(TOTAL_WINDOW_DAYS, campDay + delay),
                            status: 'PENDING',
                            messageTr: `${offerModalTarget.clubName} teklifi inceliyor. Yanıt için "+1 GÜN" ilerleyin.`,
                          },
                          ...prev,
                        ]);
                        setDayBanner(
                          `${offerModalTarget.playerName} için teklif iletildi! Yanıt Gün ${Math.min(TOTAL_WINDOW_DAYS, campDay + delay)}'de gelecek.`,
                        );
                      } else {
                        setDayBanner('Bu teklif için kullanılabilir bütçen yetersiz.');
                      }
                      setOfferModalTarget(null);
                    }}
                  >
                    <Text style={styles.modalConfirmText}>TEKLİFİ GÖNDER</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Interactive Contract Signing Ceremony Modal */}
      <SigningCeremonyModal
        candidate={signingCandidate}
        clubName={myClub.realName}
        clubSourceKey={myClub.sourceKey}
        clubVisuals={myClub.visuals}
        onConfirmSign={(jerseyNumber) => {
          if (!signingOffer) return;
          const finalFee = signingOffer.counterFeeMinor ?? signingOffer.offeredFeeMinor;
          setReservationsMinor((r) =>
            r >= signingOffer.offeredFeeMinor ? r - signingOffer.offeredFeeMinor : 0n,
          );
          setCashMinor((c) => (c >= finalFee ? c - finalFee : 0n));
          setOffers((prev) =>
            prev.map((o) =>
              o.id === signingOffer.id
                ? {
                    ...o,
                    status: 'SIGNED',
                    signedNumber: jerseyNumber,
                    messageTr: `#${jerseyNumber} numaralı forma ile resmi sözleşme imzalandı!`,
                  }
                : o,
            ),
          );
          addSignedPlayerToSquad(seasonKey, myClub.sourceKey, {
            sourceKey: signingOffer.playerKey,
            realName: signingOffer.playerName,
            aliasName: signingOffer.playerName,
            position: signingOffer.position,
            overall: signingOffer.overall,
            isForeign: signingOffer.nationality !== 'Türkiye',
            verifiedCore: false,
          });
          setDayBanner(
            `RESMİ İMZA: ${signingOffer.playerName} (#${jerseyNumber}) ${myClub.realName} kadrosuna katıldı!`,
          );
        }}
        onClose={() => setSigningOffer(null)}
      />
    </ScrollView>
  );

  if (isPreSeasonEntry) {
    return <SafeAreaView style={styles.scroll}>{content}</SafeAreaView>;
  }
  return content;
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  content: {
    paddingBottom: 32,
  },
  stickyFinance: {
    backgroundColor: TOKENS.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: 10,
  },
  financeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  topActions: {
    flexDirection: 'row',
    gap: 6,
  },
  windowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.emerald,
  },
  windowText: {
    color: TOKENS.colors.emerald,
    fontSize: 10,
    fontWeight: '800',
  },
  advanceBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.amberBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  advanceBtnText: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '900',
  },
  proceedBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proceedBtnText: {
    color: '#081408',
    fontSize: 11,
    fontWeight: '900',
  },
  financeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  financeBox: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 10,
  },
  financeLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  financeVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  subTabRow: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  subTabBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  subTabText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  subTabTextActive: {
    color: TOKENS.colors.emerald,
    fontWeight: '800',
  },
  dayToast: {
    marginHorizontal: TOKENS.spacing.md,
    marginTop: 12,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    padding: 10,
  },
  dayToastText: {
    color: TOKENS.colors.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  bodySection: {
    padding: TOKENS.spacing.md,
    gap: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterChipActive: {
    borderColor: TOKENS.colors.emerald,
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  filterText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: TOKENS.colors.emerald,
    fontWeight: '800',
  },
  tableCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 62,
    gap: 8,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  playerCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerTextCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  natBadge: {
    fontSize: 9,
    fontWeight: '900',
    color: TOKENS.colors.gold,
  },
  clubSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  scoutCol: {
    alignItems: 'flex-end',
    marginRight: 4,
  },
  scoutRange: {
    color: TOKENS.colors.emerald,
    fontSize: 11,
    fontWeight: '800',
  },
  feeText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  offerBtn: {
    minWidth: 74,
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerBtnSent: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderColor: TOKENS.colors.borderStrong,
  },
  offerBtnText: {
    color: TOKENS.colors.emerald,
    fontSize: 10,
    fontWeight: '800',
  },
  offerBtnTextSent: {
    color: TOKENS.colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 16,
  },
  emptyText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  offerRowCard: {
    padding: 12,
    gap: 6,
  },
  offerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    fontSize: 10,
    fontWeight: '900',
  },
  offerActions: {
    marginTop: 6,
  },
  signCta: {
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signCtaText: {
    color: '#1A1102',
    fontSize: 12,
    fontWeight: '900',
  },
  campKpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  campGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  campBtn: {
    width: '48%',
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 4,
  },
  campBtnTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  campBtnSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
  },
  coachCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 14,
    gap: 8,
  },
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coachName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  coachMeta: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  coachFee: {
    color: TOKENS.colors.amberSoft,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  fireBtn: {
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.dangerBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fireBtnText: {
    color: TOKENS.colors.danger,
    fontSize: 10,
    fontWeight: '900',
  },
  poachBtn: {
    minHeight: 38,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.amberBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poachBtnText: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
  },
  vacantText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  bannerInfo: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    padding: 10,
  },
  bannerInfoText: {
    color: TOKENS.colors.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,13,20,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 20,
    gap: 10,
  },
  modalPlayer: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  modalFee: {
    color: TOKENS.colors.emerald,
    fontSize: 15,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancel: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  modalConfirm: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    color: '#081408',
    fontSize: 12,
    fontWeight: '900',
  },
  offerMsg: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11.5,
    marginTop: 4,
    lineHeight: 16,
  },
  incomingActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  incAcceptBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  incAcceptText: {
    color: '#081408',
    fontSize: 11,
    fontWeight: '900',
  },
  incNegoBtn: {
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.goldBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  incNegoText: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '900',
  },
  incRejectBtn: {
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  incRejectText: {
    color: TOKENS.colors.danger,
    fontSize: 11,
    fontWeight: '900',
  },
});
