import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import {
  evaluateLockerRoomEffect,
  type LockerSpeechKey,
  type LockerSpeechOutcome,
} from '@rewrite-fc/engine';
import { TOKENS } from '../theme/tokens';

export interface LockerRoomModalProps {
  visible: boolean;
  clubName: string;
  contextLabel: string;
  isTrailingAtHalfTime?: boolean;
  reduceMotion?: boolean;
  onDeliverTalk: (
    moraleDelta: number,
    message: string,
    outcome?: LockerSpeechOutcome,
  ) => void;
  onClose: () => void;
}

const SPEECH_OPTIONS: ReadonlyArray<{
  key: LockerSpeechKey;
  tag: string;
  color: string;
  speech: string;
  hint: string;
}> = [
  {
    key: 'TACTICAL_BOARD',
    tag: 'TAKTİK TAHTASI KONUŞMASI',
    color: TOKENS.colors.sky,
    speech: 'Tahtaya bakın! Bloklar arası mesafeyi kapatıp pas üçgenleriyle rakibi çözeceğiz.',
    hint: 'Tahta çizim animasyonu • +2 Taktik Etki',
  },
  {
    key: 'IGNITE_FIRE',
    tag: 'MOTİVASYON — ORTALIĞI ALEVLENDİR!',
    color: '#F97316',
    speech: 'Bu arma için son düdüğe kadar savaşın! Bugün sahayı yakıyoruz, tribünleri ayağa kaldırın!',
    hint: 'Alev & kıvılcım animasyonu • Moral +++ / Kart Riski +',
  },
  {
    key: 'CALM_FOCUS',
    tag: 'SAKİNLEŞTİR & BASKIYI AL',
    color: TOKENS.colors.emerald,
    speech: 'Üzerinizde baskı yok. Kendi futbolunuzu oynayın, kalite bizde!',
    hint: 'Odak dalgası • Düşük Hata & Kart Riski',
  },
  {
    key: 'STRICT_DEMAND',
    tag: 'SERT UYAR & HESAP SOR',
    color: TOKENS.colors.danger,
    speech: 'Basit hatalara tahammülüm yok! Herkes formasının hakkını vermek zorunda!',
    hint: 'Yüksek Gerilim • Liderlerde Hırs Artışı',
  },
];

const SPARK_POSITIONS = [14, 34, 56, 78, 92] as const;

export function LockerRoomModal({
  visible,
  clubName,
  contextLabel,
  isTrailingAtHalfTime = false,
  reduceMotion = false,
  onDeliverTalk,
  onClose,
}: LockerRoomModalProps): React.JSX.Element {
  const [activeOutcome, setActiveOutcome] = useState<LockerSpeechOutcome | null>(null);
  const [boardStep, setBoardStep] = useState<number>(0);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const flameAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!activeOutcome) {
      setBoardStep(0);
      return;
    }

    if (activeOutcome.speech === 'TACTICAL_BOARD') {
      setBoardStep(1);
      const t1 = setTimeout(() => setBoardStep(2), 450);
      const t2 = setTimeout(() => setBoardStep(3), 900);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    if (activeOutcome.speech === 'IGNITE_FIRE' && !reduceMotion) {
      // Subtle screen shake + rising flame particles loop
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 6, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -6, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 4, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();

      flameAnim.setValue(0);
      const loop = Animated.loop(
        Animated.timing(flameAnim, {
          toValue: 1,
          duration: 1300,
          useNativeDriver: true,
        }),
      );
      loop.start();
      return () => loop.stop();
    }

    if (!reduceMotion) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.45, duration: 700, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    return undefined;
  }, [activeOutcome, flameAnim, pulseAnim, reduceMotion, shakeAnim]);

  const handleSelect = (key: LockerSpeechKey) => {
    const outcome = evaluateLockerRoomEffect(key, isTrailingAtHalfTime);
    setActiveOutcome(outcome);
    onDeliverTalk(outcome.moraleDelta, outcome.summaryTr, outcome);
  };

  const isFire = activeOutcome?.speech === 'IGNITE_FIRE';
  const isBoard = activeOutcome?.speech === 'TACTICAL_BOARD';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            isFire && styles.cardFire,
            { transform: [{ translateX: shakeAnim }] },
          ]}
        >
          {/* Rising Fire Spark Particles when IGNITE_FIRE is active */}
          {isFire && !reduceMotion && (
            <View style={styles.sparkLayer} pointerEvents="none">
              {SPARK_POSITIONS.map((leftPct, idx) => {
                const translateY = flameAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [110, -24 - idx * 8],
                });
                const opacity = flameAnim.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [0, 0.95, 0],
                });
                return (
                  <Animated.View
                    key={leftPct}
                    style={[
                      styles.sparkDot,
                      {
                        left: `${leftPct}%`,
                        opacity,
                        transform: [{ translateY }],
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, isFire && { color: '#FB923C' }]}>
                {isFire
                  ? '🔥 SOYUNMA ODASI ALEV ALDI!'
                  : isBoard
                    ? '📋 TAKTİK TAHTASI BRİFİNGİ'
                    : 'SOYUNMA ODASI KONUŞMASI'}
              </Text>
              <Text style={styles.title}>{clubName}</Text>
              <Text style={styles.sub}>{contextLabel}</Text>
            </View>
          </View>

          {activeOutcome ? (
            <View style={styles.cinematicStage}>
              {/* Animated Visual Scene based on chosen speech */}
              {isBoard ? (
                <View style={styles.boardBox}>
                  <Svg width="100%" height={152} viewBox="0 0 300 152">
                    <Defs>
                      <LinearGradient id="boardBg" x1="0%" y1="0%" x2="100%" y2="100%">
                        <Stop offset="0%" stopColor="#0E2A22" />
                        <Stop offset="100%" stopColor="#081915" />
                      </LinearGradient>
                    </Defs>
                    <Rect x={2} y={2} width={296} height={148} rx={12} fill="url(#boardBg)" stroke={TOKENS.colors.gold} strokeWidth={2} />
                    <Line x1={150} y1={4} x2={150} y2={148} stroke="rgba(255,255,255,0.2)" strokeWidth={1.2} />
                    <Circle cx={150} cy={76} r={22} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={1.2} />

                    {/* Manager silhouette pointing at board */}
                    <Circle cx={28} cy={38} r={9} fill={TOKENS.colors.gold} />
                    <Path d="M 16 74 C 16 56 40 56 40 74 Z" fill="#1E293B" stroke={TOKENS.colors.gold} strokeWidth={1.2} />

                    {/* Formation nodes */}
                    <Circle cx={88} cy={46} r={7} fill={TOKENS.colors.emerald} />
                    <Circle cx={88} cy={106} r={7} fill={TOKENS.colors.emerald} />
                    <Circle cx={146} cy={76} r={7} fill={TOKENS.colors.emerald} />
                    <Circle cx={224} cy={44} r={7} fill={TOKENS.colors.danger} />
                    <Circle cx={224} cy={108} r={7} fill={TOKENS.colors.danger} />

                    {/* Progressive Animated Tactical Chalk Arrows */}
                    {boardStep >= 1 && (
                      <Line x1={96} y1={46} x2={138} y2={72} stroke={TOKENS.colors.gold} strokeWidth={2.6} strokeDasharray="5,3" />
                    )}
                    {boardStep >= 2 && (
                      <Line x1={154} y1={72} x2={256} y2={38} stroke={TOKENS.colors.emerald} strokeWidth={3} />
                    )}
                    {boardStep >= 3 && (
                      <Line x1={96} y1={106} x2={252} y2={110} stroke={TOKENS.colors.sky} strokeWidth={2.5} strokeDasharray="4,3" />
                    )}
                  </Svg>
                </View>
              ) : (
                <Animated.View
                  style={[
                    styles.moodStage,
                    isFire
                      ? { backgroundColor: 'rgba(249,115,22,0.18)', borderColor: '#F97316' }
                      : activeOutcome.speech === 'STRICT_DEMAND'
                        ? { backgroundColor: 'rgba(239,68,68,0.16)', borderColor: TOKENS.colors.danger }
                        : { backgroundColor: 'rgba(56,189,248,0.14)', borderColor: TOKENS.colors.sky },
                    { opacity: isFire ? 1 : pulseAnim },
                  ]}
                >
                  <Text style={styles.moodStageTitle}>
                    {isFire
                      ? '🔥 TAKIM ATEŞLENDİ! TRİBÜNLER İNLEYECEK!'
                      : activeOutcome.speech === 'STRICT_DEMAND'
                        ? '⚡ SERT UYARI — SOYUNMA ODASI GERİLDİ!'
                        : '🛡️ SOĞUKKANLI ODAK — BASKI ALINDI'}
                  </Text>
                </Animated.View>
              )}

              <Text style={styles.summaryText}>{activeOutcome.summaryTr}</Text>

              {/* Player Reaction Bubbles */}
              <View style={styles.reactionsCol}>
                {activeOutcome.playerReactions.map((r) => (
                  <View
                    key={r.label}
                    style={[
                      styles.reactionPill,
                      r.mood === 'TENSE' && styles.reactionPillTense,
                    ]}
                  >
                    <Text
                      style={[
                        styles.reactionText,
                        r.mood === 'TENSE' && { color: TOKENS.colors.danger },
                      ]}
                    >
                      {r.label}
                    </Text>
                  </View>
                ))}
              </View>

              <Pressable
                style={[styles.doneBtn, isFire && { backgroundColor: '#F97316' }]}
                onPress={() => {
                  setActiveOutcome(null);
                  onClose();
                }}
              >
                <Text style={styles.doneText}>SAHAYA ÇIK →</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.list}>
              {SPEECH_OPTIONS.map((s) => (
                <Pressable
                  key={s.key}
                  style={styles.speechCard}
                  onPress={() => handleSelect(s.key)}
                >
                  <View style={styles.speechHead}>
                    <Text style={[styles.speechTag, { color: s.color }]}>{s.tag}</Text>
                  </View>
                  <Text style={styles.speechText}>“{s.speech}”</Text>
                  <Text style={styles.speechHint}>{s.hint}</Text>
                </Pressable>
              ))}

              <Pressable style={styles.skipBtn} onPress={onClose}>
                <Text style={styles.skipText}>Konuşma Yapmadan Geç</Text>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,8,15,0.92)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.borderStrong,
    overflow: 'hidden',
  },
  cardFire: {
    borderColor: '#F97316',
    backgroundColor: '#1A1110',
  },
  sparkLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sparkDot: {
    position: 'absolute',
    bottom: 20,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FB923C',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  sub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  list: {
    gap: 8,
  },
  speechCard: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 13,
    padding: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  speechHead: {
    marginBottom: 4,
  },
  speechTag: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  speechText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12.5,
    lineHeight: 17,
  },
  speechHint: {
    color: TOKENS.colors.textMuted,
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 5,
  },
  skipBtn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  skipText: {
    color: TOKENS.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  cinematicStage: {
    gap: 12,
  },
  boardBox: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  moodStage: {
    borderRadius: 14,
    padding: 18,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  moodStageTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  summaryText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    fontWeight: '700',
  },
  reactionsCol: {
    gap: 6,
  },
  reactionPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.35)',
  },
  reactionPillTense: {
    backgroundColor: TOKENS.colors.dangerBg,
    borderColor: 'rgba(239,68,68,0.45)',
  },
  reactionText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11.5,
    fontWeight: '800',
  },
  doneBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    color: '#081408',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
