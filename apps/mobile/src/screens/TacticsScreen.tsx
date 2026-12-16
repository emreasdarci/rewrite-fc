import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { TeamTactics } from '@rewrite-fc/engine';
import { resolveManagedClub } from '../store/careerStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface TacticsScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  tactics: TeamTactics;
  onChangeTactics: (next: TeamTactics) => void;
}

type FormationKey = '4-2-3-1' | '4-3-3' | '4-4-2' | '3-5-2';

interface PitchNode {
  x: number;
  y: number;
  role: string;
}

const FORMATIONS: Readonly<Record<FormationKey, readonly PitchNode[]>> = {
  '4-2-3-1': [
    { x: 160, y: 318, role: 'GK' },
    { x: 48, y: 262, role: 'LB' },
    { x: 118, y: 270, role: 'CB' },
    { x: 202, y: 270, role: 'CB' },
    { x: 272, y: 262, role: 'RB' },
    { x: 115, y: 206, role: 'CDM' },
    { x: 205, y: 206, role: 'CDM' },
    { x: 60, y: 136, role: 'LW' },
    { x: 160, y: 142, role: 'CAM' },
    { x: 260, y: 136, role: 'RW' },
    { x: 160, y: 66, role: 'ST' },
  ],
  '4-3-3': [
    { x: 160, y: 318, role: 'GK' },
    { x: 48, y: 262, role: 'LB' },
    { x: 118, y: 270, role: 'CB' },
    { x: 202, y: 270, role: 'CB' },
    { x: 272, y: 262, role: 'RB' },
    { x: 84, y: 188, role: 'CM' },
    { x: 160, y: 206, role: 'CDM' },
    { x: 236, y: 188, role: 'CM' },
    { x: 62, y: 92, role: 'LW' },
    { x: 160, y: 66, role: 'ST' },
    { x: 258, y: 92, role: 'RW' },
  ],
  '4-4-2': [
    { x: 160, y: 318, role: 'GK' },
    { x: 48, y: 262, role: 'LB' },
    { x: 118, y: 270, role: 'CB' },
    { x: 202, y: 270, role: 'CB' },
    { x: 272, y: 262, role: 'RB' },
    { x: 52, y: 176, role: 'LM' },
    { x: 122, y: 186, role: 'CM' },
    { x: 198, y: 186, role: 'CM' },
    { x: 268, y: 176, role: 'RM' },
    { x: 118, y: 78, role: 'ST' },
    { x: 202, y: 78, role: 'ST' },
  ],
  '3-5-2': [
    { x: 160, y: 318, role: 'GK' },
    { x: 76, y: 266, role: 'CB' },
    { x: 160, y: 274, role: 'CB' },
    { x: 244, y: 266, role: 'CB' },
    { x: 42, y: 172, role: 'LWB' },
    { x: 108, y: 196, role: 'CM' },
    { x: 160, y: 158, role: 'CAM' },
    { x: 212, y: 196, role: 'CM' },
    { x: 278, y: 172, role: 'RWB' },
    { x: 118, y: 76, role: 'ST' },
    { x: 202, y: 76, role: 'ST' },
  ],
};

const FORMATION_KEYS: readonly FormationKey[] = [
  '4-2-3-1',
  '4-3-3',
  '4-4-2',
  '3-5-2',
];

interface TacticalSliderRowProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
}

function TacticalSliderRow({
  label,
  value,
  onChange,
}: TacticalSliderRowProps): React.JSX.Element {
  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderTop}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <View style={styles.pctPill}>
          <Text style={[styles.pctText, TABULAR_NUMS]}>%{value}</Text>
        </View>
      </View>

      <View style={styles.sliderControls}>
        <Pressable
          style={styles.stepBtn}
          onPress={() => onChange(Math.max(10, value - 5))}
        >
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>

        <View style={styles.track}>
          <View style={[styles.trackFill, { width: `${value}%` }]} />
        </View>

        <Pressable
          style={styles.stepBtn}
          onPress={() => onChange(Math.min(100, value + 5))}
        >
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function TacticsScreen({
  seasonKey,
  selectedClubSourceKey,
  tactics,
  onChangeTactics,
}: TacticsScreenProps): React.JSX.Element {
  const [formation, setFormation] = useState<FormationKey>('4-2-3-1');
  const press = Math.round(tactics.press / 100);
  const tempo = Math.round(tactics.tempo / 100);
  const width = Math.round(tactics.width / 100);
  const defLine = Math.round(tactics.defensiveLine / 100);

  const setPress = (v: number) => onChangeTactics({ ...tactics, press: v * 100 });
  const setTempo = (v: number) => onChangeTactics({ ...tactics, tempo: v * 100 });
  const setWidth = (v: number) => onChangeTactics({ ...tactics, width: v * 100 });
  const setDefLine = (v: number) => onChangeTactics({ ...tactics, defensiveLine: v * 100 });

  const { managedClub: club } = resolveManagedClub(seasonKey, selectedClubSourceKey);
  const nodes = FORMATIONS[formation];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Taktik Tahtası</Text>
        <Text style={styles.subtitle}>{club.realName} • Diziliş & Talimatlar</Text>
      </View>

      {/* Formation Selector */}
      <View style={styles.formationRow}>
        {FORMATION_KEYS.map((key) => {
          const active = formation === key;
          return (
            <Pressable
              key={key}
              style={[styles.formChip, active && styles.formChipActive]}
              onPress={() => setFormation(key)}
            >
              <Text
                style={[
                  styles.formChipText,
                  TABULAR_NUMS,
                  active && styles.formChipTextActive,
                ]}
              >
                {key}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Striped SVG Pitch with Jersey Discs & Fitness Rings */}
      <View style={styles.pitchCard}>
        <Svg width="100%" height={350} viewBox="0 0 320 350">
          {/* Alternating green turf stripes */}
          <Rect x={0} y={0} width={320} height={350} rx={12} fill={TOKENS.colors.pitchDark} />
          {[0, 70, 140, 210, 280].map((y) => (
            <Rect
              key={y}
              x={0}
              y={y}
              width={320}
              height={35}
              fill={TOKENS.colors.pitchLight}
            />
          ))}

          {/* Pitch markings */}
          <Rect
            x={10}
            y={10}
            width={300}
            height={330}
            fill="none"
            stroke={TOKENS.colors.pitchLine}
            strokeWidth={1.4}
          />
          <Line
            x1={10}
            y1={175}
            x2={310}
            y2={175}
            stroke={TOKENS.colors.pitchLine}
            strokeWidth={1.4}
          />
          <Circle
            cx={160}
            cy={175}
            r={30}
            fill="none"
            stroke={TOKENS.colors.pitchLine}
            strokeWidth={1.4}
          />
          <Rect
            x={90}
            y={10}
            width={140}
            height={48}
            fill="none"
            stroke={TOKENS.colors.pitchLine}
            strokeWidth={1.4}
          />
          <Rect
            x={90}
            y={292}
            width={140}
            height={48}
            fill="none"
            stroke={TOKENS.colors.pitchLine}
            strokeWidth={1.4}
          />

          {/* 11 Formation Nodes */}
          {nodes.map((node, idx) => {
            const player = club.keyPlayers[idx];
            const shortName = player
              ? player.realName.split(' ').slice(-1)[0] ?? node.role
              : node.role;
            const fitnessGood = idx % 4 !== 3;

            return (
              <React.Fragment key={`${formation}-${idx}`}>
                {/* Fitness outer ring */}
                <Circle
                  cx={node.x}
                  cy={node.y}
                  r={16}
                  fill="none"
                  stroke={fitnessGood ? TOKENS.colors.emeraldSoft : TOKENS.colors.amber}
                  strokeWidth={2.2}
                />
                {/* Jersey disc */}
                <Circle
                  cx={node.x}
                  cy={node.y}
                  r={12.5}
                  fill={club.visuals.primaryColor}
                  stroke={club.visuals.secondaryColor}
                  strokeWidth={2}
                />
                <SvgText
                  x={node.x}
                  y={node.y + 3.5}
                  fill="#F8FAFC"
                  fontSize={8.5}
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {node.role}
                </SvgText>
                <SvgText
                  x={node.x}
                  y={node.y + 27}
                  fill="#F8FAFC"
                  fontSize={9}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {shortName}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      {/* Tactical Sliders Card */}
      <View style={styles.slidersCard}>
        <TacticalSliderRow label="Pres Yoğunluğu" value={press} onChange={setPress} />
        <TacticalSliderRow label="Oyun Temposu" value={tempo} onChange={setTempo} />
        <TacticalSliderRow label="Oyun Genişliği" value={width} onChange={setWidth} />
        <TacticalSliderRow label="Savunma Çizgisi" value={defLine} onChange={setDefLine} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  content: {
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
    paddingBottom: 28,
  },
  header: {
    gap: 2,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
  },
  formationRow: {
    flexDirection: 'row',
    gap: TOKENS.spacing.xs,
  },
  formChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: TOKENS.radius.md,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formChipActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderColor: TOKENS.colors.emerald,
  },
  formChipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  formChipTextActive: {
    color: TOKENS.colors.emeraldSoft,
  },
  pitchCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.xs,
  },
  slidersCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
  },
  sliderRow: {
    gap: 8,
  },
  sliderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderLabel: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  pctPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pctText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  sliderControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: TOKENS.colors.emerald,
  },
});
