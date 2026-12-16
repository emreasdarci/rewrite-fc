import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import {
  generateScoutReport,
  type ClubVisuals,
  type KeyPlayer,
} from '@rewrite-fc/engine';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface PlayerProfileModalProps {
  player: KeyPlayer | null;
  clubName: string;
  clubVisuals: ClubVisuals;
  onClose: () => void;
}

interface RadarAxis {
  label: string;
  value: number;
  leagueAvg: number;
}

function buildRadarAxes(player: KeyPlayer): RadarAxis[] {
  const base = player.overall;
  const pos = player.position.toUpperCase();
  const isGk = pos === 'GK';
  const isDef = ['CB', 'LB', 'RB', 'DEF'].includes(pos);
  const isFwd = ['ST', 'CF', 'LW', 'RW', 'FWD'].includes(pos);

  const clamp = (v: number) => Math.max(40, Math.min(99, v));

  return [
    { label: 'SAV', value: clamp(base + (isDef ? 6 : isFwd ? -16 : -3)), leagueAvg: 71 },
    { label: 'FİZ', value: clamp(base + (isDef ? 4 : 1)), leagueAvg: 74 },
    { label: 'HIZ', value: clamp(base + (isFwd ? 4 : isGk ? -14 : 1)), leagueAvg: 75 },
    { label: 'VİZ', value: clamp(base + (isDef ? -2 : isGk ? -6 : 4)), leagueAvg: 73 },
    { label: 'HÜC', value: clamp(base + (isFwd ? 6 : isDef ? -12 : -1)), leagueAvg: 72 },
    { label: 'TEK', value: clamp(base + (isFwd ? 3 : isDef ? -7 : 3)), leagueAvg: 74 },
    { label: 'HAV', value: clamp(base + (isDef ? 5 : isGk ? 6 : -4)), leagueAvg: 70 },
    { label: 'ZİH', value: clamp(base + 2), leagueAvg: 75 },
  ];
}

function FootStrengthBar({
  label,
  levelLabel,
  filledCount,
  accent,
}: {
  label: string;
  levelLabel: string;
  filledCount: number;
  accent: string;
}): React.JSX.Element {
  return (
    <View style={styles.footCard}>
      <Text style={styles.footLabel}>{label}</Text>
      <Text style={styles.footLevel}>{levelLabel}</Text>
      <View style={styles.footSegRow}>
        {[1, 2, 3, 4, 5].map((i) => (
          <View
            key={i}
            style={[
              styles.footSeg,
              i <= filledCount && { backgroundColor: accent },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

function RadarChartSvg({ axes }: { axes: readonly RadarAxis[] }): React.JSX.Element {
  const cx = 122;
  const cy = 104;
  const maxR = 70;

  const pointFor = (idx: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const ringPoints = (ratio: number) =>
    axes.map((_, idx) => pointFor(idx, ratio).join(',')).join(' ');

  const playerPoints = axes
    .map((a, idx) => pointFor(idx, a.value / 100).join(','))
    .join(' ');

  const avgPoints = axes
    .map((a, idx) => pointFor(idx, a.leagueAvg / 100).join(','))
    .join(' ');

  return (
    <Svg width={244} height={208} viewBox="0 0 244 208">
      {[0.33, 0.66, 1].map((r) => (
        <Polygon
          key={r}
          points={ringPoints(r)}
          fill="none"
          stroke="rgba(244,246,250,0.12)"
          strokeWidth={1}
        />
      ))}
      {axes.map((a, idx) => {
        const [x, y] = pointFor(idx, 1);
        const [lx, ly] = pointFor(idx, 1.24);
        const [px, py] = pointFor(idx, a.value / 100);
        return (
          <React.Fragment key={a.label}>
            <Line
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(244,246,250,0.10)"
              strokeWidth={1}
            />
            <SvgText
              x={lx}
              y={ly + 3}
              fill={TOKENS.colors.textSecondary}
              fontSize={9}
              fontWeight="800"
              textAnchor="middle"
            >
              {a.label} {a.value}
            </SvgText>
            <Circle cx={px} cy={py} r={2.8} fill={TOKENS.colors.emerald} />
          </React.Fragment>
        );
      })}
      {/* League Benchmark Layer */}
      <Polygon
        points={avgPoints}
        fill="rgba(56,189,248,0.16)"
        stroke="rgba(56,189,248,0.65)"
        strokeWidth={1.3}
      />
      {/* Player Attribute Layer */}
      <Polygon
        points={playerPoints}
        fill="rgba(184,243,74,0.24)"
        stroke={TOKENS.colors.emerald}
        strokeWidth={2}
      />
    </Svg>
  );
}

export function PlayerProfileModal({
  player,
  clubName,
  clubVisuals,
  onClose,
}: PlayerProfileModalProps): React.JSX.Element {
  const [tab, setTab] = useState<'profile' | 'compare'>('profile');

  if (!player) {
    return <Modal visible={false} transparent />;
  }

  const axes = buildRadarAxes(player);
  const scout = generateScoutReport({
    playerId: player.sourceKey,
    trueOverall: player.overall,
    truePotential: Math.min(95, player.overall + 4),
    scoutLevel: 72,
    seed: player.overall * 41,
  });

  const heightCm = 172 + ((player.overall * 7) % 19);
  const reputation = player.overall >= 82 ? 'Kıtasal' : player.overall >= 76 ? 'Ulusal' : 'Lig';
  const personality = player.overall >= 80 ? 'Lider' : 'Dengeli';
  const leftFootFilled = player.overall % 2 === 0 ? 3 : 5;
  const rightFootFilled = player.overall % 2 === 0 ? 5 : 4;
  const traits =
    player.overall >= 82
      ? ['Büyük Maç Oyuncusu', 'Duran Top Ustası']
      : player.overall >= 76
        ? ['Yüksek İş Disiplini', 'Çift Yönlü']
        : ['Takım Oyuncusu'];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Stylized Procedural Portrait + Identity */}
            <View style={styles.topRow}>
              <View style={styles.portraitWrap}>
                <Svg width={64} height={64} viewBox="0 0 64 64">
                  <Circle
                    cx={32}
                    cy={32}
                    r={31}
                    fill={TOKENS.colors.cardElevated}
                    stroke={clubVisuals.secondaryColor}
                    strokeWidth={2}
                  />
                  <Path
                    d="M 10 58 C 12 43 22 39 32 39 C 42 39 52 43 54 58 Z"
                    fill={clubVisuals.primaryColor}
                  />
                  <Circle cx={32} cy={24} r={11} fill="#D8B392" />
                </Svg>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{player.realName}</Text>
                <Text style={styles.sub}>
                  {clubName} • {player.position} • {player.isForeign ? 'Yabancı' : 'Yerli'}
                </Text>
                <View style={styles.pillRow}>
                  <View style={styles.ovrPill}>
                    <Text style={[styles.ovrPillText, TABULAR_NUMS]}>OVR {player.overall}</Text>
                  </View>
                  <View style={styles.scoutPill}>
                    <Text style={[styles.scoutPillText, TABULAR_NUMS]}>
                      Scout: {scout.potentialMin}–{scout.potentialMax} (%{scout.confidencePct})
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Profile vs Compare Segmented Tabs */}
            <View style={styles.tabRow}>
              <Pressable
                style={[styles.tabBtn, tab === 'profile' && styles.tabBtnActive]}
                onPress={() => setTab('profile')}
              >
                <Text style={[styles.tabText, tab === 'profile' && styles.tabTextActive]}>
                  ANALİZ & RADAR
                </Text>
              </Pressable>
              <Pressable
                style={[styles.tabBtn, tab === 'compare' && styles.tabBtnActive]}
                onPress={() => setTab('compare')}
              >
                <Text style={[styles.tabText, tab === 'compare' && styles.tabTextActive]}>
                  LİG KIYASLAMA (FARK %)
                </Text>
              </Pressable>
            </View>

            {tab === 'profile' ? (
              <>
                {/* 8-Axis Dual-Layer Radar */}
                <View style={styles.radarBox}>
                  <RadarChartSvg axes={axes} />
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: TOKENS.colors.emerald }]} />
                      <Text style={styles.legendText}>{player.realName}</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: TOKENS.colors.sky }]} />
                      <Text style={styles.legendText}>Lig Ort.</Text>
                    </View>
                  </View>
                </View>

                {/* Metadata Strip (Height / Reputation / Personality) */}
                <View style={styles.statsRow}>
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>BOY</Text>
                    <Text style={[styles.statVal, TABULAR_NUMS]}>{heightCm} cm</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>İTİBAR</Text>
                    <Text style={[styles.statVal, { color: TOKENS.colors.gold }]}>
                      {reputation}
                    </Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>KİŞİLİK</Text>
                    <Text style={styles.statVal}>{personality}</Text>
                  </View>
                </View>

                {/* Left / Right Foot 5-Segment Bars */}
                <View style={styles.footRow}>
                  <FootStrengthBar
                    label="SOL AYAK"
                    levelLabel={leftFootFilled >= 5 ? 'Çok Güçlü' : 'Yeterli'}
                    filledCount={leftFootFilled}
                    accent={leftFootFilled >= 5 ? TOKENS.colors.emerald : TOKENS.colors.gold}
                  />
                  <FootStrengthBar
                    label="SAĞ AYAK"
                    levelLabel={rightFootFilled >= 5 ? 'Çok Güçlü' : 'Güçlü'}
                    filledCount={rightFootFilled}
                    accent={TOKENS.colors.emerald}
                  />
                </View>

                {/* Traits */}
                <View style={styles.traitsRow}>
                  {traits.map((t) => (
                    <View key={t} style={styles.traitPill}>
                      <Text style={styles.traitText}>✦ {t}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              /* Compare Table with Diff % arrows */
              <View style={styles.compareBox}>
                <View style={styles.compareHeader}>
                  <Text style={styles.compareHeadText}>PARAMETRE</Text>
                  <Text style={styles.compareHeadText}>OYUNCU</Text>
                  <Text style={styles.compareHeadText}>FARK %</Text>
                  <Text style={styles.compareHeadText}>LİG ORT.</Text>
                </View>
                {axes.map((a) => {
                  const diffPct = Math.round(((a.value - a.leagueAvg) / a.leagueAvg) * 100);
                  const positive = diffPct >= 0;
                  return (
                    <View key={a.label} style={styles.compareRow}>
                      <Text style={styles.compareMetric}>{a.label} İndeksi</Text>
                      <Text style={[styles.compareVal, TABULAR_NUMS]}>{a.value}</Text>
                      <Text
                        style={[
                          styles.compareDiff,
                          TABULAR_NUMS,
                          { color: positive ? TOKENS.colors.emerald : TOKENS.colors.danger },
                        ]}
                      >
                        {positive ? `▲ +${diffPct}%` : `▼ ${diffPct}%`}
                      </Text>
                      <Text style={[styles.compareAvg, TABULAR_NUMS]}>{a.leagueAvg}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>KAPAT</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,8,15,0.84)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: TOKENS.colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 18,
    maxHeight: '90%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  portraitWrap: {
    width: 64,
    height: 64,
  },
  name: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  sub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  ovrPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.35)',
  },
  ovrPillText: {
    color: TOKENS.colors.emerald,
    fontSize: 11,
    fontWeight: '900',
  },
  scoutPill: {
    backgroundColor: TOKENS.colors.goldBg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
  },
  scoutPillText: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '800',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 4,
    marginTop: 14,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.35)',
  },
  tabText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  tabTextActive: {
    color: TOKENS.colors.emerald,
  },
  radarBox: {
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: TOKENS.colors.bgSoft,
    borderRadius: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  statCell: {
    flex: 1,
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  statLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  statVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  footRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  footCard: {
    flex: 1,
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  footLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  footLevel: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  footSegRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 6,
  },
  footSeg: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  traitsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  traitPill: {
    backgroundColor: TOKENS.colors.bgSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  traitText: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '800',
  },
  compareBox: {
    marginTop: 12,
    backgroundColor: TOKENS.colors.bgSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    gap: 8,
  },
  compareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  compareHeadText: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  compareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  compareMetric: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    width: '36%',
  },
  compareVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
    width: '18%',
    textAlign: 'center',
  },
  compareDiff: {
    fontSize: 11,
    fontWeight: '900',
    width: '26%',
    textAlign: 'center',
  },
  compareAvg: {
    color: TOKENS.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    width: '20%',
    textAlign: 'right',
  },
  closeBtn: {
    marginTop: 14,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: TOKENS.colors.bg,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
