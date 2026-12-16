import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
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
}

function buildRadarAxes(player: KeyPlayer): RadarAxis[] {
  const base = player.overall;
  const pos = player.position.toUpperCase();
  const isGk = pos === 'GK';
  const isDef = ['CB', 'LB', 'RB', 'DEF'].includes(pos);
  const isFwd = ['ST', 'CF', 'LW', 'RW', 'FWD'].includes(pos);

  const clamp = (v: number) => Math.max(40, Math.min(99, v));

  return [
    { label: 'HIZ', value: clamp(base + (isFwd ? 4 : isGk ? -14 : 1)) },
    { label: 'ŞUT', value: clamp(base + (isFwd ? 6 : isDef ? -12 : -3)) },
    { label: 'PAS', value: clamp(base + (isDef ? -2 : isGk ? -6 : 4)) },
    { label: 'DRİB', value: clamp(base + (isFwd ? 3 : isDef ? -8 : 2)) },
    { label: 'SAV', value: clamp(base + (isDef ? 6 : isFwd ? -18 : -4)) },
    { label: 'FİZ', value: clamp(base + (isDef ? 4 : 1)) },
  ];
}

function RadarChartSvg({ axes }: { axes: readonly RadarAxis[] }): React.JSX.Element {
  const cx = 110;
  const cy = 96;
  const maxR = 66;

  const pointFor = (idx: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const ringPoints = (ratio: number) =>
    axes.map((_, idx) => pointFor(idx, ratio).join(',')).join(' ');

  const dataPoints = axes
    .map((a, idx) => pointFor(idx, a.value / 100).join(','))
    .join(' ');

  return (
    <Svg width={220} height={192} viewBox="0 0 220 192">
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
        return (
          <React.Fragment key={a.label}>
            <Line
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(244,246,250,0.12)"
              strokeWidth={1}
            />
            <SvgText
              x={lx}
              y={ly + 3}
              fill={TOKENS.colors.textSecondary}
              fontSize={9.5}
              fontWeight="800"
              textAnchor="middle"
            >
              {a.label} {a.value}
            </SvgText>
          </React.Fragment>
        );
      })}
      <Polygon
        points={dataPoints}
        fill="rgba(184,243,74,0.22)"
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

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Stylized Procedural Portrait + Identity */}
          <View style={styles.topRow}>
            <View style={styles.portraitWrap}>
              <Svg width={64} height={64} viewBox="0 0 64 64">
                <Circle cx={32} cy={32} r={31} fill={TOKENS.colors.cardElevated} stroke={clubVisuals.secondaryColor} strokeWidth={2} />
                {/* Stylized shoulders / club jersey */}
                <Path
                  d="M 10 58 C 12 43 22 39 32 39 C 42 39 52 43 54 58 Z"
                  fill={clubVisuals.primaryColor}
                />
                {/* Stylized head silhouette */}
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

          {/* 6-Axis Attribute Radar */}
          <View style={styles.radarBox}>
            <RadarChartSvg axes={axes} />
          </View>

          {/* Contract & Form Summary */}
          <View style={styles.statsRow}>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>FORM</Text>
              <Text style={[styles.statVal, TABULAR_NUMS, { color: TOKENS.colors.emerald }]}>
                İyi
              </Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>KONDİSYON</Text>
              <Text style={[styles.statVal, TABULAR_NUMS]}>%92</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>SÖZLEŞME</Text>
              <Text style={[styles.statVal, TABULAR_NUMS]}>2 Sezon</Text>
            </View>
          </View>

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>KAPAT</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,13,20,0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: TOKENS.colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 20,
    gap: 14,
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
    gap: 8,
    marginTop: 6,
  },
  ovrPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  ovrPillText: {
    color: TOKENS.colors.emerald,
    fontSize: 11,
    fontWeight: '900',
  },
  scoutPill: {
    backgroundColor: TOKENS.colors.amberBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  scoutPillText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  radarBox: {
    alignItems: 'center',
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    paddingVertical: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCell: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
  },
  statVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  closeBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
});
