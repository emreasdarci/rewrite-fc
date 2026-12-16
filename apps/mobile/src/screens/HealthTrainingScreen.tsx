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
  classifyInjuryRisk,
  evaluateIndividualTraining,
  type IndividualTrainingFocus,
  type InjuryRiskTier,
} from '@rewrite-fc/engine';
import { resolveManagedClub } from '../store/careerStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

const FOCUS_OPTIONS: ReadonlyArray<{
  key: IndividualTrainingFocus;
  label: string;
}> = [
  { key: 'KONDISYON', label: 'Kondisyon' },
  { key: 'BITIRICILIK', label: 'Bitiricilik' },
  { key: 'PAS_VIZYON', label: 'Pas/Vizyon' },
  { key: 'SAVUNMA', label: 'Savunma' },
  { key: 'REJENERASYON', label: 'Rejenerasyon' },
];

const RISK_STYLE: Readonly<Record<InjuryRiskTier, { bg: string; text: string }>> = {
  LOW: { bg: TOKENS.colors.emeraldBg, text: TOKENS.colors.emeraldSoft },
  MEDIUM: { bg: TOKENS.colors.skyBg, text: TOKENS.colors.sky },
  HIGH: { bg: TOKENS.colors.amberBg, text: TOKENS.colors.amberSoft },
  CRITICAL: { bg: TOKENS.colors.dangerBg, text: TOKENS.colors.danger },
};

export interface HealthTrainingScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  onFastForward?: () => void;
}

export function HealthTrainingScreen({
  seasonKey,
  selectedClubSourceKey,
  onFastForward,
}: HealthTrainingScreenProps): React.JSX.Element {
  const { managedClub: club } = resolveManagedClub(seasonKey, selectedClubSourceKey);
  const [selectedFocus, setSelectedFocus] =
    useState<IndividualTrainingFocus>('KONDISYON');
  const [playerFatigue, setPlayerFatigue] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    club.keyPlayers.forEach((p, idx) => {
      init[p.sourceKey] = 2800 + (idx % 5) * 1450;
    });
    return init;
  });
  const [recoveryDays, setRecoveryDays] = useState<Record<string, number>>({});

  const applyTrainingToPlayer = (sourceKey: string, idx: number): void => {
    const res = evaluateIndividualTraining({
      playerId: sourceKey,
      focus: selectedFocus,
      fatigue: playerFatigue[sourceKey] ?? 3000,
      injuryProne: 2500 + (idx % 3) * 1500,
      seed: 201011 + idx * 37,
    });
    setPlayerFatigue((prev) => ({ ...prev, [sourceKey]: res.nextFatigue }));
    if (res.injured) {
      setRecoveryDays((prev) => ({ ...prev, [sourceKey]: res.recoveryDays }));
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Pre-Season Fast-Forward Banner */}
        <View style={styles.preSeasonCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>SEZON ÖNCESİ HAZIRLIK</Text>
            <Text style={styles.bannerTitle}>Transfer & Antrenman Dönemi</Text>
          </View>
          <Pressable style={styles.fastForwardBtn} onPress={onFastForward}>
            <Text style={styles.fastForwardText}>İLK MAÇA HIZLANDIR</Text>
          </Pressable>
        </View>

        {/* Individual Training Focus Picker */}
        <Text style={styles.sectionLabel}>BİREYSEL ANTRENMAN ODAĞI</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.focusRow}>
            {FOCUS_OPTIONS.map((opt) => {
              const active = selectedFocus === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[styles.focusChip, active && styles.focusChipActive]}
                  onPress={() => setSelectedFocus(opt.key)}
                >
                  <Text
                    style={[
                      styles.focusText,
                      active && styles.focusTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Player Health & Fatigue List */}
        <Text style={styles.sectionLabel}>SAĞLIK, YORGUNLUK & SAKATLIK RİSKİ</Text>
        <View style={styles.listCard}>
          {club.keyPlayers.map((player, idx) => {
            const fatigue = playerFatigue[player.sourceKey] ?? 3000;
            const fatiguePct = Math.round(fatigue / 100);
            const risk = classifyInjuryRisk(fatigue, 2500 + (idx % 3) * 1500);
            const riskStyle = RISK_STYLE[risk];
            const injuredDays = recoveryDays[player.sourceKey] ?? 0;

            return (
              <Pressable
                key={player.sourceKey}
                style={[styles.row, idx > 0 && styles.rowBorder]}
                onPress={() => applyTrainingToPlayer(player.sourceKey, idx)}
              >
                <View style={styles.infoCol}>
                  <View style={styles.topRow}>
                    <Text style={styles.name}>{player.realName}</Text>
                    <View style={[styles.riskBadge, { backgroundColor: riskStyle.bg }]}>
                      <Text style={[styles.riskText, { color: riskStyle.text }]}>
                        {risk === 'HIGH' || risk === 'CRITICAL' ? `⚠ ${risk}` : risk}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.barRow}>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${fatiguePct}%`,
                            backgroundColor:
                              fatiguePct >= 70
                                ? TOKENS.colors.danger
                                : fatiguePct >= 45
                                  ? TOKENS.colors.amber
                                  : TOKENS.colors.emerald,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.pctText, TABULAR_NUMS]}>
                      Yorgunluk %{fatiguePct}
                    </Text>
                  </View>

                  {injuredDays > 0 && (
                    <Text style={[styles.injuryCountdown, TABULAR_NUMS]}>
                      🏥 Sakat — Dönüş: {injuredDays} gün
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  content: {
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
    paddingBottom: 28,
  },
  preSeasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    padding: 14,
  },
  eyebrow: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bannerTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  fastForwardBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fastForwardText: {
    color: '#062116',
    fontSize: 11,
    fontWeight: '900',
  },
  sectionLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  focusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  focusChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: TOKENS.radius.pill,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusChipActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderColor: TOKENS.colors.emerald,
  },
  focusText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  focusTextActive: {
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
  listCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  row: {
    padding: 12,
    minHeight: 62,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  infoCol: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  riskBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  riskText: {
    fontSize: 10,
    fontWeight: '900',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  pctText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  injuryCountdown: {
    color: TOKENS.colors.danger,
    fontSize: 11,
    fontWeight: '700',
  },
});
