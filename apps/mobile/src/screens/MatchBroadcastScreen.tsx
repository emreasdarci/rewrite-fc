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
import {
  getRefereeArchetype,
  getSeasonRule,
  simulateMatch,
  type MatchEvent,
  type MatchPlayerInput,
  type TeamTactics,
} from '@rewrite-fc/engine';
import { CinematicOverlay } from '../components/CinematicOverlay';
import { ClubShield } from '../components/ClubShield';
import {
  Pitch3DScene,
  type ManagerAnimationState,
} from '../components/Pitch3DScene';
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
  reduceMotion = false,
  onBack,
}: MatchBroadcastScreenProps): React.JSX.Element {
  const { managedClub: home, opponentClub: away } = resolveManagedClub(
    seasonKey,
    selectedClubSourceKey,
  );
  const rule = getSeasonRule(seasonKey);
  const era = getHistoricalVisualEra(seasonKey);

  // Run REAL deterministic @rewrite-fc/engine simulation (visual layer never decides outcome!)
  const simulation = useMemo(() => {
    return simulateMatch({
      seed: 202601 + home.reputation * 17 + away.reputation * 13,
      varEnabled: rule.varEnabled,
      referee: getRefereeArchetype('ref-05'),
      home: {
        teamId: home.sourceKey,
        name: home.realName,
        startingXI: buildStartingXI(
          home.sourceKey,
          home.keyPlayers,
          home.squadGenerationPolicy.calibratedTeamStrength,
        ),
        bench: [],
        tactics: initialTactics,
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
  }, [away, home, initialTactics, rule.varEnabled]);

  // Playback cursor over real engine events (preserved across 2D <-> 3D switches)
  const [showTunnel, setShowTunnel] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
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
    const timer = setInterval(() => {
      setCursor((prev) =>
        prev + 1 < simulation.events.length ? prev + 1 : prev,
      );
    }, 550);
    return () => clearInterval(timer);
  }, [paused, showTunnel, simulation.events.length]);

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
        {/* Critical Event Banner */}
        {isCritical && latestEvent && (
          <Animated.View style={[styles.toastBanner, { opacity: toastOpacity }]}>
            <Text style={styles.toastTitle}>
              {latestEvent.type === 'GOAL'
                ? 'GOOOOOL!'
                : latestEvent.type === 'VAR_REVIEW'
                  ? 'VAR İNCELEMESİ'
                  : 'KIRMIZI KART!'}
            </Text>
            <Text style={styles.toastSub}>
              {latestEvent.minute}&apos; • {latestEvent.side === 'home' ? home.realName : away.realName}
            </Text>
          </Animated.View>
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

        {/* Live Event Feed (from real engine events) */}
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
      </ScrollView>

      {/* Bottom Live-Intervention Dock */}
      <View style={styles.dock}>
        <View style={styles.dockActions}>
          <Pressable
            style={[styles.dockBtn, styles.dockBtnPrimary]}
            onPress={() => setViewMode((v) => (v === '2d' ? '3d' : '2d'))}
          >
            <Text style={styles.dockBtnPrimaryText}>
              {viewMode === '2d' ? '3D PROTOTİP' : '2D TAKTİK'}
            </Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setPaused((p) => !p)}>
            <Text style={styles.dockBtnText}>{paused ? 'DEVAM' : 'DURAKLAT'}</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setTacticsOpen(true)}>
            <Text style={styles.dockBtnText}>Taktik</Text>
          </Pressable>

          <Pressable style={styles.dockBtn} onPress={() => setSubOpen(true)}>
            <Text style={styles.dockBtnText}>Değişiklik</Text>
          </Pressable>
        </View>
      </View>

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
});
