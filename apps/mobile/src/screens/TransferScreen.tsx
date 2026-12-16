import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { generateScoutReport, getSeasonData } from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export function TransferScreen(): React.JSX.Element {
  const season = getSeasonData('2010-11');
  const [offeredIds, setOfferedIds] = useState<Record<string, boolean>>({});

  // Build scout shortlist from rival clubs in the season dataset
  const targets = season.clubs.slice(1, 7).map((club, idx) => {
    const player = club.keyPlayers[0]!;
    const scout = generateScoutReport({
      playerId: player.sourceKey,
      trueOverall: player.overall,
      truePotential: Math.min(95, player.overall + 5),
      scoutLevel: 68,
      seed: 201011 + idx * 19,
    });
    return {
      club,
      player,
      scout,
      feeText: `${(2.4 + idx * 0.9).toFixed(1)}M €`,
    };
  });

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      stickyHeaderIndices={[1]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Transfer & Gözlemci</Text>
          <Text style={styles.subtitle}>Bütçe: 14.8M € • Min-Max Scout Raporları</Text>
        </View>
      </View>

      {/* Sticky Table Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 1.8 }]}>OYUNCU</Text>
        <Text style={[styles.th, { width: 72, textAlign: 'center' }]}>SCOUT</Text>
        <Text style={[styles.th, { width: 62, textAlign: 'right' }]}>BEDEL</Text>
        <Text style={[styles.th, { width: 74, textAlign: 'right' }]}>İŞLEM</Text>
      </View>

      {/* Rows */}
      <View style={styles.tableCard}>
        {targets.map(({ club, player, scout, feeText }, idx) => {
          const sent = Boolean(offeredIds[player.sourceKey]);
          return (
            <View
              key={player.sourceKey}
              style={[styles.row, idx > 0 && styles.rowBorder]}
            >
              <View style={styles.playerCol}>
                <ClubShield
                  sourceKey={club.sourceKey}
                  primaryColor={club.visuals.primaryColor}
                  secondaryColor={club.visuals.secondaryColor}
                  pattern={club.visuals.pattern}
                  size={28}
                />
                <View style={styles.playerTextCol}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.realName}
                  </Text>
                  <Text style={styles.clubSub} numberOfLines={1}>
                    {club.realName} • {player.position}
                  </Text>
                </View>
              </View>

              <View style={styles.scoutCol}>
                <Text style={[styles.scoutRange, TABULAR_NUMS]}>
                  {scout.overallMin}–{scout.overallMax}
                </Text>
                <Text style={[styles.scoutConf, TABULAR_NUMS]}>
                  %{scout.confidencePct}
                </Text>
              </View>

              <Text style={[styles.feeText, TABULAR_NUMS]}>{feeText}</Text>

              <Pressable
                style={[styles.offerBtn, sent && styles.offerBtnSent]}
                onPress={() =>
                  setOfferedIds((prev) => ({
                    ...prev,
                    [player.sourceKey]: true,
                  }))
                }
              >
                <Text style={[styles.offerBtnText, sent && styles.offerBtnTextSent]}>
                  {sent ? 'İLETİLDİ' : 'TEKLİF'}
                </Text>
              </Pressable>
            </View>
          );
        })}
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
    paddingBottom: 28,
  },
  header: {
    marginBottom: TOKENS.spacing.md,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.cardElevated,
    borderTopLeftRadius: TOKENS.radius.card,
    borderTopRightRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  th: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  tableCard: {
    backgroundColor: TOKENS.colors.card,
    borderBottomLeftRadius: TOKENS.radius.card,
    borderBottomRightRadius: TOKENS.radius.card,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 62,
    gap: 8,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  playerCol: {
    flex: 1.8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerTextCol: {
    flex: 1,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  clubSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  scoutCol: {
    width: 64,
    alignItems: 'center',
  },
  scoutRange: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  scoutConf: {
    color: TOKENS.colors.amberSoft,
    fontSize: 10,
    fontWeight: '700',
  },
  feeText: {
    width: 58,
    textAlign: 'right',
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  offerBtn: {
    width: 70,
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerBtnSent: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderColor: TOKENS.colors.borderStrong,
  },
  offerBtnText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '800',
  },
  offerBtnTextSent: {
    color: TOKENS.colors.textSecondary,
  },
});
