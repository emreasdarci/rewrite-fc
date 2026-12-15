import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  generateScoutReport,
  getWeeklyTrainingEffect,
  type TrainingFocus,
} from '@rewrite-fc/engine';
import { COLORS } from '../theme/colors';

const TRAINING_OPTIONS: ReadonlyArray<{ focus: TrainingFocus; label: string }> = [
  { focus: 'CONDITIONING', label: 'Conditioning' },
  { focus: 'TACTICS', label: 'Tactics' },
  { focus: 'SET_PIECES', label: 'Set Pieces' },
  { focus: 'RECOVERY', label: 'Recovery' },
];

export function ClubOpsScreen(): React.JSX.Element {
  const [selectedFocus, setSelectedFocus] = useState<TrainingFocus>('TACTICS');
  const effect = getWeeklyTrainingEffect(selectedFocus);

  const sampleScoutReport = generateScoutReport({
    playerId: 'scout-target-01',
    trueOverall: 76,
    truePotential: 86,
    scoutLevel: 65,
    seed: 202324,
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Weekly Training Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>WEEKLY TRAINING SCHEDULE</Text>
          <View style={styles.grid}>
            {TRAINING_OPTIONS.map((opt) => {
              const active = selectedFocus === opt.focus;
              return (
                <Pressable
                  key={opt.focus}
                  style={[styles.focusBtn, active && styles.focusBtnActive]}
                  onPress={() => setSelectedFocus(opt.focus)}
                >
                  <Text style={[styles.focusText, active && styles.focusTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>FORM</Text>
              <Text style={[styles.metricValue, { color: COLORS.positive }]}>
                +{(effect.formDelta / 100).toFixed(1)}%
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>INJURY RISK</Text>
              <Text
                style={[
                  styles.metricValue,
                  { color: effect.injuryRiskFp >= 600 ? COLORS.amber : COLORS.positive },
                ]}
              >
                {(effect.injuryRiskFp / 100).toFixed(1)}%
              </Text>
            </View>
          </View>
        </View>

        {/* Scout Report Card (Min-Max Range Only) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>SCOUT REPORT (ESTIMATED RANGE)</Text>
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>OVERALL RANGE</Text>
              <Text style={styles.metricValue}>
                {sampleScoutReport.overallMin}–{sampleScoutReport.overallMax}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>POTENTIAL RANGE</Text>
              <Text style={[styles.metricValue, { color: COLORS.positive }]}>
                {sampleScoutReport.potentialMin}–{sampleScoutReport.potentialMax}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>CONFIDENCE</Text>
              <Text style={[styles.metricValue, { color: COLORS.amber }]}>
                {sampleScoutReport.confidencePct}%
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: 14,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  focusBtn: {
    width: '48%',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  focusBtnActive: {
    backgroundColor: COLORS.positive,
    borderColor: COLORS.positive,
  },
  focusText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  focusTextActive: {
    color: COLORS.background,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  metricLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  metricValue: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
});
