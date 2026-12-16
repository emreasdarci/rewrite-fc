import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import {
  generatePostMatchPressQuestions,
  getRefereeArchetype,
  getSeasonRule,
  simulateMatch,
  type LockerSpeechOutcome,
  type MatchEvent,
  type MatchPlanOutcome,
  type MatchPlayerInput,
  type TeamTactics,
} from '@rewrite-fc/engine';
import { CinematicOverlay } from '../components/CinematicOverlay';
import { ClubShield } from '../components/ClubShield';
import { LockerRoomModal } from '../components/LockerRoomModal';
import {
  Pitch3DScene,
  type ManagerAnimationState,
} from '../components/Pitch3DScene';
import { PressConferenceModal } from '../components/PressConferenceModal';
import { TacticalPitch2D } from '../components/TacticalPitch2D';
import { resolveManagedClub } from '../store/careerStore';
import {
  TABULAR_NUMS,
  TOKENS,
  getEraLabelTr,
  getHistoricalVisualEra,
} from '../theme/tokens';

export interface MatchBroadcastScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  initialTactics: TeamTactics;
  matchPlanOutcome?: MatchPlanOutcome | null;
  preMatchSpeech?: LockerSpeechOutcome | null;
  reduceMotion?: boolean;
  onBack: () => void;
}

function toRoleGroup(pos: string): MatchPlayerInput['position'] {
  const u = pos.toUpperCase();
  if (u === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'DEF'].includes(u)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(u)) return 'MID';
  return 'FWD';
}

function buildStartingXI(
  prefix: string,
  keyPlayers: ReadonlyArray<{
    sourceKey: string;
    realName: string;
    position: string;
    overall: number;
    isForeign: boolean;
  }>,
  baseOverall: number,
): MatchPlayerInput[] {
  const xi: MatchPlayerInput[] = keyPlayers.slice(0, 11).map((p) => ({
    id: p.sourceKey,
    name: p.realName,
    position: toRoleGroup(p.position),
    overall: p.overall,
    isForeign: p.isForeign,
  }));
  const fillRoles: readonly MatchPlayerInput['position'][] = [
    'GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD',
  ];
  while (xi.length < 11) {
    const idx = xi.length;
    xi.push({
      id: `${prefix}-fill-${idx}`,
      name: `Oyuncu #${idx + 1}`,
      position: fillRoles[idx] ?? 'MID',
      overall: baseOverall,
      isForeign: false,
    });
  }
  return xi;
}

export function MatchBroadcastScreen({
  seasonKey,
  selectedClubSourceKey,
  initialTactics,
  matchPlanOutcome = null,
  preMatchSpeech = null,
  reduceMotion = false,
  onBack,
}: MatchBroadcastScreenProps): React.JSX.Element {
  const { managedClub: home, opponentClub: away } = resolveManagedClub(
    seasonKey,
    selectedClubSourceKey,
  );
  const rule = getSeasonRule(seasonKey);
  const era = getHistoricalVisualEra(seasonKey);

  // Pure football math modifier from pre-match opponent analysis + locker room talk
  const preMatchOverallDelta =
    (matchPlanOutcome?.effectiveOverallDelta ?? 0) +
    (preMatchSpeech?.effectiveOverallDelta ?? 0);

  // Run REAL deterministic @rewrite-fc/engine simulation (visual layer never decides outcome!)
  const simulation = useMemo(() => {
    const clampTactic = (v: number) => Math.max(1500, Math.min(9500, v));
    const effectiveTactics: TeamTactics = {
      ...initialTactics,
      press: clampTactic(initialTactics.press + (matchPlanOutcome?.pressDelta ?? 0)),
      tempo: clampTactic(initialTactics.tempo + (matchPlanOutcome?.tempoDelta ?? 0)),
    };
    const homeBaseXI = buildStartingXI(
      home.sourceKey,
      home.keyPlayers,
      home.squadGenerationPolicy.calibratedTeamStrength,
    ).map((p) => ({
      ...p,
      overall: Math.max(55, Math.min(96, p.overall + preMatchOverallDelta)),
    }));

    return simulateMatch({
      seed: 202601 + home.reputation * 17 + away.reputation * 13 + preMatchOverallDelta * 7,
      varEnabled: rule.varEnabled,
      referee: getRefereeArchetype('ref-05'),
      home: {
        teamId: home.sourceKey,
        name: home.realName,
        startingXI: homeBaseXI,
        bench: [],
        tactics: effectiveTactics,
      },
      away: {
        teamId: away.sourceKey,
        name: away.realName,
        startingXI: buildStartingXI(
          away.sourceKey,
          away.keyPlayers,
          away.squadGenerationPolicy.calibratedTeamStrength,
        ),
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
  }, [away, home, initialTactics, matchPlanOutcome, preMatchOverallDelta, rule.varEnabled]);

  // Playback cursor over real engine events (preserved across 2D <-> 3D switches)
  const [showTunnel, setShowTunnel] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [speedMult, setSpeedMult] = useState<1 | 2 | 4>(1);
  const [analysisTab, setAnalysisTab] = useState<'feed' | 'stats' | 'passmap' | 'lineups'>('feed');
  const [lockerOpen, setLockerOpen] = useState<boolean>(false);
  const [postPressOpen, setPostPressOpen] = useState<boolean>(false);
  const [cursor, setCursor] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(60);
  const [pressPct, setPressPct] = useState<number>(Math.round(initialTactics.press / 100));
  const [tempoPct, setTempoPct] = useState<number>(Math.round(initialTactics.tempo / 100));
  const [tacticsOpen, setTacticsOpen] = useState<boolean>(false);
  const [subOpen, setSubOpen] = useState<boolean>(false);
  const [liveNotes, setLiveNotes] = useState<string[]>([]);

  const toastOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showTunnel || paused) return;
    const intervalMs = speedMult === 4 ? 140 : speedMult === 2 ? 280 : 550;
    const timer = setInterval(() => {
      setCursor((prev) =>
        prev + 1 < simulation.events.length ? prev + 1 : prev,
      );
    }, intervalMs);
    return () => clearInterval(timer);
  }, [paused, showTunnel, simulation.events.length, speedMult]);

  const seenEvents: MatchEvent[] = simulation.events.slice(0, cursor + 1);
  const latestEvent = seenEvents[seenEvents.length - 1];

  // Derive live score, minute, ball coordinates & momentum strictly from engine events
  let liveHomeGoals = 0;
  let liveAwayGoals = 0;
  let homeMomentumCount = 1;
  let awayMomentumCount = 1;

  for (const ev of seenEvents) {
    if (ev.type === 'GOAL') {
      if (ev.side === 'home') liveHomeGoals += 1;
      if (ev.side === 'away') liveAwayGoals += 1;
    }
  }
  for (const ev of seenEvents.slice(-14)) {
    if (ev.side === 'home') homeMomentumCount += 1;
    if (ev.side === 'away') awayMomentumCount += 1;
  }

  const momentumHomePct = Math.round(
    (homeMomentumCount / (homeMomentumCount + awayMomentumCount)) * 100,
  );
  const liveMinute = latestEvent?.minute ?? 1;
  const ballX = latestEvent ? Math.round(latestEvent.pitchPos.x / 10) : 50;
  const ballY = latestEvent ? Math.round((latestEvent.pitchPos.y / 680) * 100) : 50;
  const isFinished = cursor >= simulation.events.length - 1;

  const postMatchQuestions = useMemo(
    () =>
      generatePostMatchPressQuestions({
        clubName: home.realName,
        opponentName: away.realName,
        homeGoals: simulation.homeGoals,
        awayGoals: simulation.awayGoals,
        events: simulation.events,
        analysisMatched: matchPlanOutcome?.analysisMatched ?? true,
      }),
    [away.realName, home.realName, matchPlanOutcome?.analysisMatched, simulation],
  );

  const isCritical =
    latestEvent?.type === 'GOAL' ||
    latestEvent?.type === 'VAR_REVIEW' ||
    latestEvent?.type === 'RED';

  useEffect(() => {
    if (!isCritical) return;
    toastOpacity.setValue(1);
    if (!reduceMotion) {
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }
  }, [cursor, isCritical, reduceMotion, toastOpacity]);

  const homeMgrState: ManagerAnimationState =
    latestEvent?.type === 'GOAL' && latestEvent.side === 'home'
      ? 'celebration'
      : latestEvent?.type === 'RED' && latestEvent.side === 'home'
        ? 'protest'
        : 'idle';

  const awayMgrState: ManagerAnimationState =
    latestEvent?.type === 'GOAL' && latestEvent.side === 'away'
      ? 'celebration'
      : latestEvent?.type === 'RED' && latestEvent.side === 'away'
        ? 'protest'
        : 'idle';

  const recentFeed = [...seenEvents]
    .filter((e) =>
      ['GOAL', 'SHOT', 'SAVE', 'YELLOW', 'RED', 'VAR_REVIEW', 'CHANCE'].includes(
        e.type,
      ),
    )
    .slice(-5)
    .reverse();

  // Derive live broadcast statistics strictly from seen engine events
  const liveStats = useMemo(() => {
    let homeShots = 0;
    let awayShots = 0;
    let homeOnTarget = 0;
    let awayOnTarget = 0;
    let homeFouls = 0;
    let awayFouls = 0;
    let homeYellows = 0;
    let awayYellows = 0;
    let homeTouches = 1;
    let awayTouches = 1;

    for (const ev of seenEvents) {
      if (ev.side === 'home') homeTouches += 1;
      if (ev.side === 'away') awayTouches += 1;
      if (ev.type === 'SHOT' || ev.type === 'GOAL' || ev.type === 'SAVE') {
        if (ev.side === 'home') homeShots += 1;
        else awayShots += 1;
      }
      if (ev.type === 'GOAL' || ev.type === 'SAVE') {
        if (ev.side === 'home') homeOnTarget += 1;
        else awayOnTarget += 1;
      }
      if (ev.type === 'FOUL') {
        if (ev.side === 'home') homeFouls += 1;
        else awayFouls += 1;
      }
      if (ev.type === 'YELLOW') {
        if (ev.side === 'home') homeYellows += 1;
        else awayYellows += 1;
      }
    }

    const possHome = Math.round((homeTouches / (homeTouches + awayTouches)) * 100);
    return {
      homeShots,
      awayShots,
      homeOnTarget,
      awayOnTarget,
      homeXg: (homeShots * 0.14 + homeOnTarget * 0.19).toFixed(2),
      awayXg: (awayShots * 0.14 + awayOnTarget * 0.19).toFixed(2),
      homeFouls,
      awayFouls,
      homeYellows,
      awayYellows,
      possHome,
      possAway: 100 - possHome,
    };
  }, [seenEvents]);

  const homeXI = useMemo(
    () =>
      buildStartingXI(
        home.sourceKey,
        home.keyPlayers,
        home.squadGenerationPolicy.calibratedTeamStrength,
      ),
    [home],
  );
  const awayXI = useMemo(
    () =>
      buildStartingXI(
        away.sourceKey,
        away.keyPlayers,
        away.squadGenerationPolicy.calibratedTeamStrength,
      ),
    [away],
  );

  const playerRatings = useMemo(() => {
    const scoreBoost = (liveHomeGoals - liveAwayGoals) * 0.25;
    return homeXI.map((p, idx) => {
      const base = 6.5 + ((p.overall - 72) * 0.04) + scoreBoost + ((idx + liveMinute) % 3) * 0.1;
      const rating = Math.max(5.4, Math.min(9.4, base));
      const stamina = Math.max(48, 98 - Math.round(liveMinute * 0.42) - (idx % 4) * 2);
      return { ...p, jersey: idx + 1, rating, stamina };
    });
  }, [homeXI, liveAwayGoals, liveHomeGoals, liveMinute]);

  return (
    <SafeAreaView style={styles.root}>
      {/* Skippable Tunnel Walkout Cinematic */}
      <CinematicOverlay
        visible={showTunnel}
        kind="TUNNEL"
        title={`${home.realName} — ${away.realName}`}
        subtitle={`${seasonKey} • ${getEraLabelTr(era)} • ${rule.varEnabled ? 'VAR Aktif' : 'VAR Yok'}`}
        accentColor={TOKENS.colors.emerald}
        reduceMotion={reduceMotion}
        onDismiss={() => setShowTunnel(false)}
      />

      {/* Top Broadcast Scoreboard Bar (Era Styled) */}
      <View
        style={[
          styles.scoreboard,
          era === 'retro' && styles.scoreboardRetro,
          era === 'transition' && styles.scoreboardTransition,
        ]}
      >
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <View style={styles.scoreCenter}>
          <View style={styles.sideTeam}>
            <ClubShield
              sourceKey={home.sourceKey}
              primaryColor={home.visuals.primaryColor}
              secondaryColor={home.visuals.secondaryColor}
              pattern={home.visuals.pattern}
              size={28}
            />
            <Text style={styles.shortCode}>{home.realName.slice(0, 3).toUpperCase()}</Text>
          </View>

          <View style={styles.scoreBox}>
            <Text style={[styles.scoreDigits, TABULAR_NUMS]}>
              {liveHomeGoals} - {liveAwayGoals}
            </Text>
            <View style={styles.clockPill}>
              <Text style={[styles.clockText, TABULAR_NUMS]}>
                {isFinished ? 'MS' : `${liveMinute}'`}
              </Text>
            </View>
          </View>

          <View style={styles.sideTeam}>
            <Text style={styles.shortCode}>{away.realName.slice(0, 3).toUpperCase()}</Text>
            <ClubShield
              sourceKey={away.sourceKey}
              primaryColor={away.visuals.primaryColor}
              secondaryColor={away.visuals.secondaryColor}
              pattern={away.visuals.pattern}
              size={28}
            />
          </View>
        </View>

        <View style={styles.eraTag}>
          <Text style={[styles.eraTagText, TABULAR_NUMS]}>
            {viewMode === '3d' ? `${fps} FPS` : getEraLabelTr(era).split(' ')[0]}
          </Text>
        </View>
      </View>

      {/* Main Match Stage */}
      <ScrollView contentContainerStyle={styles.stage}>
        {/* Pre-Match Analysis & Locker Room Effect Pill */}
        {matchPlanOutcome && (
          <View
            style={[
              styles.analysisPill,
              matchPlanOutcome.analysisMatched
                ? { borderColor: TOKENS.colors.emerald, backgroundColor: TOKENS.colors.emeraldBg }
                : { borderColor: TOKENS.colors.danger, backgroundColor: TOKENS.colors.dangerBg },
            ]}
          >
            <Text
              style={[
                styles.analysisPillTitle,
                {
                  color: matchPlanOutcome.analysisMatched
                    ? TOKENS.colors.emerald
                    : TOKENS.colors.danger,
                },
              ]}
            >
              {matchPlanOutcome.headlineTr}
            </Text>
            <Text style={styles.analysisPillSub}>{matchPlanOutcome.detailTr}</Text>
          </View>
        )}

        {/* Full-Time Post-Match Press Conference CTA */}
        {isFinished && (
          <View style={styles.fullTimeCard}>
            <Text style={styles.fullTimeEyebrow}>MAÇ SONA ERDİ</Text>
            <Text style={[styles.fullTimeScore, TABULAR_NUMS]}>
              {home.realName} {liveHomeGoals} - {liveAwayGoals} {away.realName}
            </Text>
            <View style={styles.fullTimeActions}>
              <Pressable
                style={styles.pressCtaBtn}
                onPress={() => setPostPressOpen(true)}
              >
                <Text style={styles.pressCtaText}>📷 BASIN TOPLANTISINA ÇIK</Text>
              </Pressable>
              <Pressable style={styles.exitCtaBtn} onPress={onBack}>
                <Text style={styles.exitCtaText}>KULÜBE DÖN</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Critical Event Banner */}
        {isCritical && latestEvent && latestEvent.type !== 'VAR_REVIEW' && (
          <Animated.View style={[styles.toastBanner, { opacity: toastOpacity }]}>
            <Text style={styles.toastTitle}>
              {latestEvent.type === 'GOAL' ? 'GOOOOOL!' : 'KIRMIZI KART!'}
            </Text>
            <Text style={styles.toastSub}>
              {latestEvent.minute}&apos; • {latestEvent.side === 'home' ? home.realName : away.realName}
            </Text>
          </Animated.View>
        )}

        {/* VAR Broadcast Viewfinder Decision Overlay */}
        {latestEvent?.type === 'VAR_REVIEW' && (
          <View style={styles.varOverlay}>
            <View style={styles.varBadge}>
              <Text style={styles.varBadgeText}>VAR</Text>
            </View>
            <Text style={styles.varTitle}>VAR KARARI</Text>
            <Text style={styles.varVerdict}>Pozisyon İncelendi • Karar Onaylandı</Text>
            <Text style={styles.varSub}>
              {latestEvent.minute}&apos; • {latestEvent.side === 'home' ? home.realName : away.realName}
            </Text>
          </View>
        )}

        {/* 2D Default Pitch or Isolated 3D Prototype */}
        {viewMode === '2d' ? (
          <View style={styles.pitch2dWrap}>
            <TacticalPitch2D
              homeKit={{
                primaryColor: home.visuals.primaryColor,
                secondaryColor: home.visuals.secondaryColor,
              }}
              awayKit={{
                primaryColor: away.visuals.primaryColor,
                secondaryColor: away.visuals.secondaryColor,
              }}
              ballX={ballX}
              ballY={ballY}
              carrierIndex={latestEvent ? latestEvent.zone + 3 : 7}
            />
          </View>
        ) : (
          <View style={styles.pitch3dWrap}>
            <Pitch3DScene
              homeKit={{
                primaryColor: home.visuals.primaryColor,
                secondaryColor: home.visuals.secondaryColor,
              }}
              awayKit={{
                primaryColor: away.visuals.primaryColor,
                secondaryColor: away.visuals.secondaryColor,
              }}
              homeManagerState={homeMgrState}
              awayManagerState={awayMgrState}
              cameraMode={isCritical ? 'cutscene' : 'full3d'}
              onFpsUpdate={setFps}
            />
          </View>
        )}

        {/* Live Momentum Bar */}
        <View style={styles.momentumCard}>
          <View style={styles.momentumTop}>
            <Text style={styles.momentumLabel}>MOMENTUM</Text>
            <Text style={[styles.momentumPct, TABULAR_NUMS]}>
              %{momentumHomePct} — %{100 - momentumHomePct}
            </Text>
          </View>
          <View style={styles.momentumTrack}>
            <View
              style={[
                styles.momentumHome,
                { width: `${momentumHomePct}%` },
              ]}
            />
          </View>
        </View>

        {/* Live 11-Player Rating Strip (FM / Broadcast Style) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ratingStrip}
        >
          {playerRatings.map((p) => {
            const ratingBg =
              p.rating >= 7.4
                ? TOKENS.colors.emerald
                : p.rating >= 6.8
                  ? '#84CC16'
                  : p.rating >= 6.2
                    ? TOKENS.colors.gold
                    : TOKENS.colors.danger;
            const shortName = p.name.split(' ').slice(-1)[0] ?? p.name;
            return (
              <View key={p.id} style={styles.ratingChip}>
                <Text style={styles.ratingPos}>{p.position}</Text>
                <View
                  style={[
                    styles.ratingJersey,
                    { backgroundColor: home.visuals.primaryColor },
                  ]}
                >
                  <Text style={[styles.ratingJerseyNum, TABULAR_NUMS]}>{p.jersey}</Text>
                </View>
                <Text style={styles.ratingName} numberOfLines={1}>
                  {shortName}
                </Text>
                <View style={styles.ratingBottom}>
                  <View style={[styles.ratingPill, { backgroundColor: ratingBg }]}>
                    <Text style={[styles.ratingPillText, TABULAR_NUMS]}>
                      {p.rating.toFixed(1)}
                    </Text>
                  </View>
                  <Text style={[styles.staminaMini, TABULAR_NUMS]}>%{p.stamina}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Match Analysis Tabs (Feed / Stats / Pass Map / Lineups) */}
        <View style={styles.analysisTabs}>
          {(
            [
              { key: 'feed', label: 'Akış' },
              { key: 'stats', label: 'İstatistik' },
              { key: 'passmap', label: 'Pas Ağı' },
              { key: 'lineups', label: 'Kadrolar' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.key}
              style={[
                styles.analysisTabBtn,
                analysisTab === t.key && styles.analysisTabBtnActive,
              ]}
              onPress={() => setAnalysisTab(t.key)}
            >
              <Text
                style={[
                  styles.analysisTabText,
                  analysisTab === t.key && styles.analysisTabTextActive,
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {analysisTab === 'feed' && (
          <View style={styles.feedCard}>
            <Text style={styles.momentumLabel}>CANLI OLAY AKIŞI</Text>
            {liveNotes.map((n, i) => (
              <Text key={`note-${i}`} style={styles.feedNote}>
                • {n}
              </Text>
            ))}
            {recentFeed.map((ev) => (
              <View key={ev.seq} style={styles.feedRow}>
                <Text style={[styles.feedMin, TABULAR_NUMS]}>{ev.minute}&apos;</Text>
                <Text style={styles.feedText}>
                  {ev.type} • {ev.side === 'home' ? home.realName : away.realName}
                </Text>
              </View>
            ))}
          </View>
        )}

        {analysisTab === 'stats' && (
          <View style={styles.feedCard}>
            <Text style={styles.momentumLabel}>CANLI MAÇ İSTATİSTİKLERİ</Text>
            {[
              { label: 'Topla Oynama %', h: liveStats.possHome, a: liveStats.possAway },
              { label: 'Toplam Şut', h: liveStats.homeShots, a: liveStats.awayShots },
              { label: 'İsabetli Şut', h: liveStats.homeOnTarget, a: liveStats.awayOnTarget },
              { label: 'Beklenen Gol (xG)', h: Number(liveStats.homeXg), a: Number(liveStats.awayXg) },
              { label: 'Faul', h: liveStats.homeFouls, a: liveStats.awayFouls },
              { label: 'Sarı Kart', h: liveStats.homeYellows, a: liveStats.awayYellows },
            ].map((row) => {
              const total = Math.max(0.01, row.h + row.a);
              const hPct = Math.round((row.h / total) * 100);
              return (
                <View key={row.label} style={styles.statBarBlock}>
                  <View style={styles.statBarHeader}>
                    <Text style={[styles.statBarNum, TABULAR_NUMS]}>{row.h}</Text>
                    <Text style={styles.statBarLabel}>{row.label}</Text>
                    <Text style={[styles.statBarNum, TABULAR_NUMS]}>{row.a}</Text>
                  </View>
                  <View style={styles.statBarTrack}>
                    <View
                      style={[
                        styles.statBarFillHome,
                        { width: `${hPct}%`, backgroundColor: home.visuals.primaryColor },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {analysisTab === 'passmap' && (
          <View style={styles.feedCard}>
            <Text style={styles.momentumLabel}>PAS AĞI & ORTALAMA POZİSYONLAR</Text>
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <Svg width={290} height={156} viewBox="0 0 290 156">
                <Rect x={2} y={2} width={286} height={152} rx={10} fill="#0D221B" stroke="rgba(255,255,255,0.22)" strokeWidth={1.2} />
                <Line x1={145} y1={2} x2={145} y2={154} stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
                <Circle cx={145} cy={78} r={22} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
                {/* Passing links */}
                <Line x1={38} y1={78} x2={92} y2={48} stroke={TOKENS.colors.emerald} strokeWidth={2.2} strokeOpacity={0.65} />
                <Line x1={92} y1={48} x2={156} y2={76} stroke={TOKENS.colors.emerald} strokeWidth={3} strokeOpacity={0.85} />
                <Line x1={92} y1={108} x2={156} y2={76} stroke={TOKENS.colors.emerald} strokeWidth={2.4} strokeOpacity={0.75} />
                <Line x1={156} y1={76} x2={224} y2={44} stroke={TOKENS.colors.gold} strokeWidth={2.6} strokeOpacity={0.85} />
                <Line x1={156} y1={76} x2={232} y2={106} stroke={TOKENS.colors.emerald} strokeWidth={2.2} strokeOpacity={0.75} />
                {/* Player Nodes */}
                {[
                  { n: 1, x: 38, y: 78 },
                  { n: 4, x: 92, y: 48 },
                  { n: 5, x: 92, y: 108 },
                  { n: 8, x: 156, y: 76 },
                  { n: 10, x: 224, y: 44 },
                  { n: 9, x: 232, y: 106 },
                ].map((node) => (
                  <React.Fragment key={node.n}>
                    <Circle
                      cx={node.x}
                      cy={node.y}
                      r={10}
                      fill={home.visuals.primaryColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                    <SvgText
                      x={node.x}
                      y={node.y + 3.5}
                      fill="#FFFFFF"
                      fontSize={9}
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      {node.n}
                    </SvgText>
                  </React.Fragment>
                ))}
              </Svg>
            </View>
          </View>
        )}

        {analysisTab === 'lineups' && (
          <View style={styles.feedCard}>
            <Text style={styles.momentumLabel}>SAHADAKİ KADROLAR & REYTİNGLER</Text>
            <View style={styles.lineupCols}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.lineupTeamHead}>{home.realName}</Text>
                {playerRatings.slice(0, 7).map((p) => (
                  <View key={p.id} style={styles.lineupRow}>
                    <Text style={styles.lineupName} numberOfLines={1}>
                      {p.jersey}. {p.name}
                    </Text>
                    <Text style={[styles.lineupRate, TABULAR_NUMS]}>{p.rating.toFixed(1)}</Text>
                  </View>
                ))}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.lineupTeamHead}>{away.realName}</Text>
                {awayXI.slice(0, 7).map((p, idx) => (
                  <View key={p.id} style={styles.lineupRow}>
                    <Text style={styles.lineupName} numberOfLines={1}>
                      {idx + 1}. {p.name}
                    </Text>
                    <Text style={[styles.lineupRate, TABULAR_NUMS]}>
                      {(6.4 + (idx % 3) * 0.3).toFixed(1)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Live-Intervention Dock */}
      <View style={styles.dock}>
        <View style={styles.dockActions}>
          <Pressable
            style={[styles.dockBtn, styles.dockBtnPrimary]}
            onPress={() => setViewMode((v) => (v === '2d' ? '3d' : '2d'))}
          >
            <Text style={styles.dockBtnPrimaryText}>
              {viewMode === '2d' ? '3D' : '2D'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.dockBtn}
            onPress={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
          >
            <Text style={[styles.dockBtnText, TABULAR_NUMS]}>{speedMult}x</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setPaused((p) => !p)}>
            <Text style={styles.dockBtnText}>{paused ? '▶' : '⏸'}</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setTacticsOpen(true)}>
            <Text style={styles.dockBtnText}>Taktik</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setSubOpen(true)}>
            <Text style={styles.dockBtnText}>Değiş.</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setLockerOpen(true)}>
            <Text style={styles.dockBtnText}>Konuşma</Text>
          </Pressable>
        </View>
      </View>

      <LockerRoomModal
        visible={lockerOpen}
        clubName={home.realName}
        contextLabel={`Canlı Maç • ${liveMinute}. Dakika`}
        isTrailingAtHalfTime={liveHomeGoals < liveAwayGoals}
        reduceMotion={reduceMotion}
        onDeliverTalk={(_delta, msg) => {
          setLiveNotes((prev) => [`${liveMinute}' Soyunma Odası / Kenar: ${msg}`, ...prev]);
        }}
        onClose={() => setLockerOpen(false)}
      />

      <PressConferenceModal
        visible={postPressOpen}
        clubName={home.realName}
        opponentName={away.realName}
        seasonKey={seasonKey}
        dynamicQuestions={postMatchQuestions}
        reduceMotion={reduceMotion}
        onComplete={(_delta, summary, headline) => {
          setLiveNotes((prev) => [
            `Basın: ${headline ?? summary}`,
            ...prev,
          ]);
        }}
        onClose={() => setPostPressOpen(false)}
      />

      {/* Quick Tactics Modal */}
      <Modal visible={tacticsOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>CANLI TAKTİK MÜDAHALE</Text>
            <View style={styles.quickRow}>
              <Text style={styles.quickLabel}>Pres: %{pressPct}</Text>
              <View style={styles.quickBtns}>
                <Pressable style={styles.miniBtn} onPress={() => setPressPct((p) => Math.max(20, p - 10))}>
                  <Text style={styles.miniBtnText}>−</Text>
                </Pressable>
                <Pressable style={styles.miniBtn} onPress={() => setPressPct((p) => Math.min(100, p + 10))}>
                  <Text style={styles.miniBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.quickRow}>
              <Text style={styles.quickLabel}>Tempo: %{tempoPct}</Text>
              <View style={styles.quickBtns}>
                <Pressable style={styles.miniBtn} onPress={() => setTempoPct((t) => Math.max(20, t - 10))}>
                  <Text style={styles.miniBtnText}>−</Text>
                </Pressable>
                <Pressable style={styles.miniBtn} onPress={() => setTempoPct((t) => Math.min(100, t + 10))}>
                  <Text style={styles.miniBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Pressable
              style={styles.modalCloseBtn}
              onPress={() => {
                setTacticsOpen(false);
                setLiveNotes((prev) => [
                  `${liveMinute}' Taktik komutu: Pres %${pressPct}, Tempo %${tempoPct}`,
                  ...prev.slice(0, 2),
                ]);
              }}
            >
              <Text style={styles.modalCloseText}>UYGULA</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Substitution Modal */}
      <Modal visible={subOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>OYUNCU DEĞİŞİKLİĞİ</Text>
            {home.keyPlayers.slice(0, 3).map((p) => (
              <Pressable
                key={p.sourceKey}
                style={styles.subRow}
                onPress={() => {
                  setSubOpen(false);
                  setLiveNotes((prev) => [
                    `${liveMinute}' Değişiklik komutu kaydedildi (${p.realName})`,
                    ...prev.slice(0, 2),
                  ]);
                }}
              >
                <Text style={styles.subName}>{p.realName}</Text>
                <Text style={[styles.subMeta, TABULAR_NUMS]}>
                  {p.position} • OVR {p.overall}
                </Text>
              </Pressable>
            ))}
            <Pressable style={styles.modalCloseBtn} onPress={() => setSubOpen(false)}>
              <Text style={styles.modalCloseText}>KAPAT</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: TOKENS.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  scoreboardRetro: {
    borderBottomColor: TOKENS.colors.gold,
    borderBottomWidth: 2,
  },
  scoreboardTransition: {
    borderBottomColor: TOKENS.colors.sky,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  scoreCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sideTeam: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shortCode: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  scoreBox: {
    alignItems: 'center',
    gap: 2,
  },
  scoreDigits: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  clockPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  clockText: {
    color: TOKENS.colors.emerald,
    fontSize: 11,
    fontWeight: '800',
  },
  eraTag: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: TOKENS.colors.cardElevated,
  },
  eraTagText: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  stage: {
    padding: TOKENS.spacing.md,
    gap: 12,
  },
  toastBanner: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toastTitle: {
    color: TOKENS.colors.emerald,
    fontSize: 13,
    fontWeight: '900',
  },
  toastSub: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    marginTop: 2,
  },
  pitch2dWrap: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 8,
  },
  pitch3dWrap: {
    height: 240,
    borderRadius: TOKENS.radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  momentumCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 8,
  },
  momentumTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  momentumLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  momentumPct: {
    color: TOKENS.colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  momentumTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.cardElevated,
    overflow: 'hidden',
  },
  momentumHome: {
    height: '100%',
    backgroundColor: TOKENS.colors.emerald,
  },
  feedCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 6,
  },
  feedRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  feedMin: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '800',
    width: 28,
  },
  feedText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  feedNote: {
    color: TOKENS.colors.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  dock: {
    backgroundColor: TOKENS.colors.card,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
    padding: TOKENS.spacing.sm,
  },
  dockActions: {
    flexDirection: 'row',
    gap: 6,
  },
  dockBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockBtnPrimary: {
    backgroundColor: TOKENS.colors.emerald,
    borderColor: TOKENS.colors.emerald,
  },
  dockBtnText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  dockBtnPrimaryText: {
    color: '#081408',
    fontSize: 11,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,13,20,0.78)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: TOKENS.colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quickLabel: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  quickBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  miniBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBtnText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.bg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  subName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  subMeta: {
    color: TOKENS.colors.emerald,
    fontSize: 12,
    fontWeight: '800',
  },
  modalCloseBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: '#081408',
    fontSize: 13,
    fontWeight: '900',
  },
  varOverlay: {
    backgroundColor: '#0C1222',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#A855F7',
  },
  varBadge: {
    backgroundColor: '#A855F7',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  varBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  varTitle: {
    color: '#C084FC',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  varVerdict: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  varSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  ratingStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  ratingChip: {
    width: 72,
    backgroundColor: TOKENS.colors.card,
    borderRadius: 12,
    padding: 7,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  ratingPos: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
  },
  ratingJersey: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  ratingJerseyNum: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  ratingName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  ratingBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingPill: {
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  ratingPillText: {
    color: '#081408',
    fontSize: 9.5,
    fontWeight: '900',
  },
  staminaMini: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  analysisTabs: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    gap: 4,
  },
  analysisTabBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analysisTabBtnActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.35)',
  },
  analysisTabText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  analysisTabTextActive: {
    color: TOKENS.colors.emerald,
  },
  statBarBlock: {
    gap: 4,
    marginTop: 6,
  },
  statBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statBarLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  statBarNum: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '900',
    minWidth: 32,
    textAlign: 'center',
  },
  statBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  statBarFillHome: {
    height: '100%',
  },
  lineupCols: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  lineupTeamHead: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 4,
  },
  lineupRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  lineupName: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: 10.5,
    fontWeight: '700',
    marginRight: 4,
  },
  lineupRate: {
    color: TOKENS.colors.emerald,
    fontSize: 10.5,
    fontWeight: '900',
  },
  analysisPill: {
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    gap: 3,
  },
  analysisPillTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  analysisPillSub: {
    color: TOKENS.colors.textPrimary,
    fontSize: 11.5,
  },
  fullTimeCard: {
    backgroundColor: 'rgba(17,25,35,0.96)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.gold,
    alignItems: 'center',
    gap: 10,
  },
  fullTimeEyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  fullTimeScore: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  fullTimeActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  pressCtaBtn: {
    flex: 2,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  pressCtaText: {
    color: '#081408',
    fontSize: 12,
    fontWeight: '900',
  },
  exitCtaBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitCtaText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
});
