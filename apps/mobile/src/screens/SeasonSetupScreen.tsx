import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ALL_SEASONS_RULES,
  type ScheduleConfig,
  type ScheduleMode,
} from '@rewrite-fc/engine';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface SeasonSetupScreenProps {
  onContinue: (params: {
    mode: 'solo' | 'group';
    seasonKey: string;
    scheduleMode: ScheduleMode;
    scheduleConfig: ScheduleConfig;
    inviteCode?: string;
  }) => void;
}

const SCHEDULE_MODES: ReadonlyArray<{
  key: ScheduleMode;
  title: string;
  desc: string;
}> = [
  {
    key: 'INSTANT_READY',
    title: 'Anında / Hazır Olduğunda',
    desc: 'Hazır butonuna basıldığında maçlar hemen oynanır',
  },
  {
    key: 'HOURLY',
    title: 'Saatlik Lig',
    desc: 'Seçtiğin saat aralığında otomatik fikstür ilerler',
  },
  {
    key: 'DAILY',
    title: 'Günlük Lig',
    desc: 'Her gün 20:00 saatinde 1 hafta oynanır',
  },
  {
    key: 'WEEKLY_REALISTIC',
    title: 'Gerçekçi Haftalık Fikstür',
    desc: 'Cuma 20:00, Cmt/Paz 16:00 & 19:00, Pzt 20:00',
  },
];

export function SeasonSetupScreen({
  onContinue,
}: SeasonSetupScreenProps): React.JSX.Element {
  const [mode, setMode] = useState<'solo' | 'group'>('solo');
  const [selectedSeason, setSelectedSeason] = useState<string>('2010-11');
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('INSTANT_READY');
  const [hourlyInterval, setHourlyInterval] = useState<1 | 2 | 4>(2);
  const [joinCode, setJoinCode] = useState<string>('');

  const buildScheduleConfig = (): ScheduleConfig => ({
    intervalHours: hourlyInterval,
    dailyHourLocal: 20,
    timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>SEZON & MOD SEÇİMİ</Text>
          <Text style={styles.title}>Hangi Efsaneyi Yeniden Yazacaksın?</Text>
        </View>

        {/* Mode Toggle */}
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeCard, mode === 'solo' && styles.modeCardActive]}
            onPress={() => setMode('solo')}
          >
            <Text style={styles.modeTitle}>Tek Oyunculu</Text>
            <Text style={styles.modeSub}>Hızlı Kariyer</Text>
          </Pressable>
          <Pressable
            style={[styles.modeCard, mode === 'group' && styles.modeCardActive]}
            onPress={() => setMode('group')}
          >
            <Text style={styles.modeTitle}>Grup Ligi</Text>
            <Text style={styles.modeSub}>Arkadaşlarınla Kur / Katıl</Text>
          </Pressable>
        </View>

        {/* Join via 6-char invite code */}
        {mode === 'group' && (
          <View style={styles.joinCard}>
            <Text style={styles.joinLabel}>DAVET KODUYLA KATIL (6 KARAKTER)</Text>
            <View style={styles.joinRow}>
              <TextInput
                style={[styles.codeInput, TABULAR_NUMS]}
                value={joinCode}
                onChangeText={(t) => setJoinCode(t.toUpperCase().slice(0, 6))}
                placeholder="RF0001"
                placeholderTextColor={TOKENS.colors.textMuted}
                autoCapitalize="characters"
                maxLength={6}
              />
              <Pressable
                style={[
                  styles.joinBtn,
                  joinCode.length < 6 && { opacity: 0.45 },
                ]}
                disabled={joinCode.length < 6}
                onPress={() =>
                  onContinue({
                    mode: 'group',
                    seasonKey: selectedSeason,
                    scheduleMode,
                    scheduleConfig: buildScheduleConfig(),
                    inviteCode: joinCode,
                  })
                }
              >
                <Text style={styles.joinBtnText}>KATIL</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Match Schedule Cadence Selector */}
        <Text style={styles.sectionLabel}>MAÇ TAKVİMİ HIZI</Text>
        <View style={styles.cadenceList}>
          {SCHEDULE_MODES.map((opt) => {
            const active = scheduleMode === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[styles.cadenceCard, active && styles.seasonCardActive]}
                onPress={() => setScheduleMode(opt.key)}
              >
                <Text style={styles.cadenceTitle}>{opt.title}</Text>
                <Text style={styles.cadenceDesc}>{opt.desc}</Text>
                {active && opt.key === 'HOURLY' && (
                  <View style={styles.hourlyRow}>
                    {([1, 2, 4] as const).map((h) => (
                      <Pressable
                        key={h}
                        style={[
                          styles.hourChip,
                          hourlyInterval === h && styles.hourChipActive,
                        ]}
                        onPress={() => setHourlyInterval(h)}
                      >
                        <Text
                          style={[
                            styles.hourChipText,
                            TABULAR_NUMS,
                            hourlyInterval === h && styles.hourChipTextActive,
                          ]}
                        >
                          {h} Saat
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* All 10 Historical Seasons */}
        <Text style={styles.sectionLabel}>10 TARİHİ SÜPER LİG SEZONU</Text>
        <View style={styles.seasonList}>
          {ALL_SEASONS_RULES.seasons.map((s) => {
            const active = s.seasonKey === selectedSeason;
            return (
              <Pressable
                key={s.seasonKey}
                style={[styles.seasonCard, active && styles.seasonCardActive]}
                onPress={() => setSelectedSeason(s.seasonKey)}
              >
                <View style={styles.seasonTop}>
                  <Text style={[styles.seasonKey, TABULAR_NUMS]}>{s.seasonKey}</Text>
                  <View style={styles.badges}>
                    <View style={styles.badge}>
                      <Text style={[styles.badgeText, TABULAR_NUMS]}>
                        {s.teamCount} Takım
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.badge,
                        s.varEnabled
                          ? { backgroundColor: TOKENS.colors.emeraldBg }
                          : { backgroundColor: TOKENS.colors.cardElevated },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color: s.varEnabled
                              ? TOKENS.colors.emeraldSoft
                              : TOKENS.colors.textMuted,
                          },
                        ]}
                      >
                        {s.varEnabled ? 'VAR AÇIK' : 'VAR YOK'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.seasonTitle}>{s.title}</Text>
                <Text style={styles.seasonRule}>{s.foreignRule.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={styles.ctaBtn}
          onPress={() =>
            onContinue({
              mode,
              seasonKey: selectedSeason,
              scheduleMode,
              scheduleConfig: buildScheduleConfig(),
            })
          }
        >
          <Text style={styles.ctaText}>
            {mode === 'solo' ? 'KULÜP SEÇİMİNE GEÇ' : 'GRUP LOBİSİ OLUŞTUR'}
          </Text>
        </Pressable>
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
    paddingBottom: 32,
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeCard: {
    flex: 1,
    minHeight: 72,
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    justifyContent: 'center',
  },
  modeCardActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderColor: TOKENS.colors.emerald,
  },
  modeTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  modeSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  joinCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 8,
  },
  joinLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  joinRow: {
    flexDirection: 'row',
    gap: 8,
  },
  codeInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    paddingHorizontal: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
  },
  joinBtn: {
    minWidth: 84,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#1A1102',
    fontSize: 12,
    fontWeight: '900',
  },
  sectionLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  seasonList: {
    gap: 10,
  },
  seasonCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 14,
    gap: 6,
  },
  seasonCardActive: {
    borderColor: TOKENS.colors.emerald,
    backgroundColor: '#112625',
  },
  seasonTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seasonKey: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 15,
    fontWeight: '900',
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  seasonTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  seasonRule: {
    color: TOKENS.colors.amberSoft,
    fontSize: 11,
    fontWeight: '700',
  },
  ctaBtn: {
    minHeight: 48,
    borderRadius: TOKENS.radius.md,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  ctaText: {
    color: '#062116',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  cadenceList: {
    gap: 8,
  },
  cadenceCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 4,
  },
  cadenceTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  cadenceDesc: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
  },
  hourlyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  hourChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: 8,
    backgroundColor: TOKENS.colors.bg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourChipActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderColor: TOKENS.colors.emerald,
  },
  hourChipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  hourChipTextActive: {
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
});
