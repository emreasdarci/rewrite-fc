import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ClubShield } from '../components/ClubShield';
import {
  Pitch3DScene,
  type ManagerAnimationState,
} from '../components/Pitch3DScene';
import { TacticalPitch2D } from '../components/TacticalPitch2D';
import { resolveManagedClub } from '../store/careerStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface MatchBroadcastScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  onBack: () => void;
}

type BannerKind = 'GOAL' | 'VAR' | 'RED' | 'MANAGER';

interface EventBanner {
  kind: BannerKind;
  title: string;
  subtitle: string;
}

const BANNER_STYLES: Readonly<Record<BannerKind, { bg: string; accent: string }>> = {
  GOAL: { bg: TOKENS.colors.emeraldBg, accent: TOKENS.colors.emeraldSoft },
  VAR: { bg: TOKENS.colors.amberBg, accent: TOKENS.colors.amberSoft },
  RED: { bg: TOKENS.colors.dangerBg, accent: TOKENS.colors.danger },
  MANAGER: { bg: TOKENS.colors.skyBg, accent: TOKENS.colors.sky },
};

const BENCH_PLAYERS = [
  { id: 'b1', name: 'Semih Şentürk', pos: 'ST', ovr: 79 },
  { id: 'b2', name: 'Selçuk Şahin', pos: 'CDM', ovr: 76 },
  { id: 'b3', name: 'Caner Erkin', pos: 'LW', ovr: 78 },
] as const;

export function MatchBroadcastScreen({
  seasonKey,
  selectedClubSourceKey,
  onBack,
}: MatchBroadcastScreenProps): React.JSX.Element {
  const { managedClub: home, opponentClub: away } = resolveManagedClub(
    seasonKey,
    selectedClubSourceKey,
  );

  // Persistent match state (never reset when toggling 2D <-> 3D)
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [cameraMode, setCameraMode] = useState<'full3d' | 'cutscene'>('full3d');
  const [minute, setMinute] = useState<number>(64);
  const [homeGoals, setHomeGoals] = useState<number>(2);
  const [awayGoals] = useState<number>(1);
  const [ballX, setBallX] = useState<number>(58);
  const [ballY, setBallY] = useState<number>(46);
  const [fps, setFps] = useState<number>(60);
  const [press, setPress] = useState<number>(65);
  const [tempo, setTempo] = useState<number>(60);
  const [homeMgr, setHomeMgr] = useState<ManagerAnimationState>('idle');
  const [awayMgr, setAwayMgr] = useState<ManagerAnimationState>('idle');
  const [commentary, setCommentary] = useState<string>(
    "64' Orta sahada yüksek pres! Ev sahibi hızlı atağa çıkıyor.",
  );
  const [tacticsOpen, setTacticsOpen] = useState<boolean>(false);
  const [subOpen, setSubOpen] = useState<boolean>(false);
  const [usedSubs, setUsedSubs] = useState<Record<string, boolean>>({});
  const [banner, setBanner] = useState<EventBanner | null>(null);

  const bannerAnim = useRef(new Animated.Value(0)).current;

  // Smooth 2D ball interpolation & match clock tick (preserved across 2D/3D switches)
  useEffect(() => {
    const id = setInterval(() => {
      setMinute((m) => (m < 90 ? m + 1 : 90));
      setBallX((x) => 25 + ((x + 13) % 55));
      setBallY((y) => 22 + ((y + 17) % 56));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const triggerBanner = (next: EventBanner, mgrState: ManagerAnimationState): void => {
    setBanner(next);
    setHomeMgr(mgrState);
    setAwayMgr(mgrState === 'celebration' ? 'protest' : 'idle');
    setCameraMode('cutscene');
    setCommentary(`${minute}' ${next.title} — ${next.subtitle}`);

    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.timing(bannerAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.delay(2200),
      Animated.timing(bannerAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setBanner(null);
      setCameraMode('full3d');
      setHomeMgr('idle');
      setAwayMgr('idle');
    });
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* Top Broadcast Scoreboard Bar */}
      <View style={styles.scoreboard}>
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
              {homeGoals} - {awayGoals}
            </Text>
            <View style={styles.clockPill}>
              <Text style={[styles.clockText, TABULAR_NUMS]}>{minute}&apos;</Text>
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

        <View style={styles.fpsPill}>
          <Text style={[styles.fpsText, TABULAR_NUMS]}>{fps}</Text>
        </View>
      </View>

      {/* Main Pitch Stage */}
      <View style={styles.stage}>
        {/* Animated Event Banner Toast */}
        {banner !== null && (
          <Animated.View
            style={[
              styles.toastBanner,
              {
                backgroundColor: BANNER_STYLES[banner.kind].bg,
                borderColor: BANNER_STYLES[banner.kind].accent,
                opacity: bannerAnim,
                transform: [
                  {
                    translateY: bannerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-18, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text
              style={[
                styles.toastTitle,
                { color: BANNER_STYLES[banner.kind].accent },
              ]}
            >
              {banner.title}
            </Text>
            <Text style={styles.toastSub}>{banner.subtitle}</Text>
          </Animated.View>
        )}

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
              carrierIndex={7}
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
              homeManagerState={homeMgr}
              awayManagerState={awayMgr}
              cameraMode={cameraMode}
              onFpsUpdate={setFps}
            />
          </View>
        )}

        {/* Quick Broadcast Event Preview Strip */}
        <View style={styles.eventTriggerRow}>
          <Pressable
            style={styles.eventChip}
            onPress={() => {
              setHomeGoals((g) => g + 1);
              triggerBanner(
                { kind: 'GOAL', title: 'GOL!', subtitle: `${home.realName} ağları havalandırdı!` },
                'celebration',
              );
            }}
          >
            <Text style={[styles.eventChipText, { color: TOKENS.colors.emeraldSoft }]}>
              + GOL
            </Text>
          </Pressable>
          <Pressable
            style={styles.eventChip}
            onPress={() =>
              triggerBanner(
                { kind: 'VAR', title: 'VAR İNCELEMESİ', subtitle: 'Ceza sahası pozisyonu kontrol ediliyor.' },
                'protest',
              )
            }
          >
            <Text style={[styles.eventChipText, { color: TOKENS.colors.amberSoft }]}>
              VAR
            </Text>
          </Pressable>
          <Pressable
            style={styles.eventChip}
            onPress={() =>
              triggerBanner(
                { kind: 'RED', title: 'KIRMIZI KART', subtitle: 'Sert müdahale sonrası oyun dışı!' },
                'protest',
              )
            }
          >
            <Text style={[styles.eventChipText, { color: TOKENS.colors.danger }]}>
              KIRMIZI
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Bottom Live-Intervention Dock */}
      <View style={styles.dock}>
        <View style={styles.tickerBox}>
          <View style={styles.tickerDot} />
          <Text style={styles.tickerText} numberOfLines={2}>
            {commentary}
          </Text>
        </View>

        <View style={styles.dockActions}>
          <Pressable
            style={[styles.dockBtn, styles.dockBtnPrimary]}
            onPress={() => setViewMode((v) => (v === '2d' ? '3d' : '2d'))}
          >
            <Text style={styles.dockBtnPrimaryText}>
              {viewMode === '2d' ? '3D GÖRÜNÜM' : '2D TAKTİK'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.dockBtn}
            onPress={() => setTacticsOpen(true)}
          >
            <Text style={styles.dockBtnText}>Taktik ({press}%)</Text>
          </Pressable>

          <Pressable
            style={styles.dockBtn}
            onPress={() => setSubOpen(true)}
          >
            <Text style={styles.dockBtnText}>Değişiklik</Text>
          </Pressable>
        </View>
      </View>

      {/* Quick Tactics Sheet Modal */}
      <Modal visible={tacticsOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>CANLI TAKTİK MÜDAHALE</Text>
            <View style={styles.quickControlRow}>
              <Text style={styles.quickLabel}>Pres Yoğunluğu: %{press}</Text>
              <View style={styles.quickBtns}>
                <Pressable style={styles.miniBtn} onPress={() => setPress((p) => Math.max(20, p - 10))}>
                  <Text style={styles.miniBtnText}>−</Text>
                </Pressable>
                <Pressable style={styles.miniBtn} onPress={() => setPress((p) => Math.min(100, p + 10))}>
                  <Text style={styles.miniBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.quickControlRow}>
              <Text style={styles.quickLabel}>Oyun Temposu: %{tempo}</Text>
              <View style={styles.quickBtns}>
                <Pressable style={styles.miniBtn} onPress={() => setTempo((t) => Math.max(20, t - 10))}>
                  <Text style={styles.miniBtnText}>−</Text>
                </Pressable>
                <Pressable style={styles.miniBtn} onPress={() => setTempo((t) => Math.min(100, t + 10))}>
                  <Text style={styles.miniBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Pressable
              style={styles.modalCloseBtn}
              onPress={() => {
                setTacticsOpen(false);
                setCommentary(`${minute}' Taktik güncellendi: Pres %${press}, Tempo %${tempo}.`);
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
            {BENCH_PLAYERS.map((p) => {
              const used = Boolean(usedSubs[p.id]);
              return (
                <Pressable
                  key={p.id}
                  style={[styles.subRow, used && { opacity: 0.45 }]}
                  disabled={used}
                  onPress={() => {
                    setUsedSubs((prev) => ({ ...prev, [p.id]: true }));
                    setSubOpen(false);
                    setCommentary(`${minute}' Değişiklik: ${p.name} (${p.pos}) oyuna girdi!`);
                  }}
                >
                  <Text style={styles.subName}>{p.name}</Text>
                  <Text style={[styles.subMeta, TABULAR_NUMS]}>
                    {p.pos} • OVR {p.ovr}
                  </Text>
                </Pressable>
              );
            })}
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
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    gap: 12,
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
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  fpsPill: {
    width: 44,
    height: 28,
    borderRadius: 8,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fpsText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  stage: {
    flex: 1,
    padding: TOKENS.spacing.md,
    justifyContent: 'center',
    gap: 12,
  },
  toastBanner: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.7,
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
    height: 260,
    borderRadius: TOKENS.radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  eventTriggerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  eventChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  dock: {
    backgroundColor: TOKENS.colors.card,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: 12,
  },
  tickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  tickerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.emerald,
  },
  tickerText: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  dockActions: {
    flexDirection: 'row',
    gap: 8,
  },
  dockBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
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
    fontSize: 12,
    fontWeight: '800',
  },
  dockBtnPrimaryText: {
    color: '#062116',
    fontSize: 12,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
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
  quickControlRow: {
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
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  modalCloseBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalCloseText: {
    color: '#062116',
    fontSize: 13,
    fontWeight: '900',
  },
});
