import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  getSeasonData,
  getSeasonRule,
  type ScheduleConfig,
  type ScheduleMode,
} from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import { formatScheduleBadge } from '../store/careerStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface LeagueScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  scheduleMode: ScheduleMode;
  scheduleConfig: ScheduleConfig;
}

export function LeagueScreen({
  seasonKey,
  selectedClubSourceKey,
  scheduleMode,
  scheduleConfig,
}: LeagueScreenProps): React.JSX.Element {
  const season = getSeasonData(seasonKey);
  const rule = getSeasonRule(seasonKey);
  const totalTeams = season.clubs.length;
  const scheduleLabel = formatScheduleBadge(scheduleMode, scheduleConfig);

  const sortedClubs = [...season.clubs].sort(
    (a, b) => a.historicalBaseline.rank - b.historicalBaseline.rank,
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      stickyHeaderIndices={[1]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Puan Durumu</Text>
        <Text style={styles.subtitle}>
          {seasonKey} Sezonu • {scheduleLabel}
        </Text>
      </View>

      {/* Sticky Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { width: 28 }]}>#</Text>
        <Text style={[styles.th, { flex: 1 }]}>KULÜP</Text>
        <Text style={[styles.th, styles.numCol]}>O</Text>
        <Text style={[styles.th, styles.numCol]}>G</Text>
        <Text style={[styles.th, styles.numCol]}>B</Text>
        <Text style={[styles.th, styles.numCol]}>M</Text>
        <Text style={[styles.th, styles.numCol]}>AV</Text>
        <Text style={[styles.th, styles.ptsCol]}>P</Text>
      </View>

      <View style={styles.tableCard}>
        {sortedClubs.map((club, idx) => {
          const rank = club.historicalBaseline.rank;
          const isChampionsLeague = rank <= 2;
          const isEurope = rank >= 3 && rank <= 4;
          const isRelegation = rank > totalTeams - rule.relegationCount;

          const zoneColor = isChampionsLeague
            ? TOKENS.colors.emerald
            : isEurope
              ? TOKENS.colors.amber
              : isRelegation
                ? TOKENS.colors.danger
                : 'transparent';

          return (
            <View
              key={club.sourceKey}
              style={[
                styles.row,
                idx > 0 && styles.rowBorder,
                club.sourceKey === selectedClubSourceKey && {
                  backgroundColor: 'rgba(16,185,129,0.10)',
                },
              ]}
            >
              {/* Rank Zone Color Bar */}
              <View style={[styles.zoneBar, { backgroundColor: zoneColor }]} />

              <Text style={[styles.rankText, TABULAR_NUMS]}>{rank}</Text>

              <View style={styles.clubCol}>
                <ClubShield
                  sourceKey={club.sourceKey}
                  primaryColor={club.visuals.primaryColor}
                  secondaryColor={club.visuals.secondaryColor}
                  pattern={club.visuals.pattern}
                  size={24}
                />
                <Text style={styles.clubName} numberOfLines={1}>
                  {club.realName}
                </Text>
              </View>

              <Text style={[styles.cellNum, TABULAR_NUMS]}>
                {club.historicalBaseline.played}
              </Text>
              <Text style={[styles.cellNum, TABULAR_NUMS]}>
                {club.historicalBaseline.won}
              </Text>
              <Text style={[styles.cellNum, TABULAR_NUMS]}>
                {club.historicalBaseline.drawn}
              </Text>
              <Text style={[styles.cellNum, TABULAR_NUMS]}>
                {club.historicalBaseline.lost}
              </Text>
              <Text style={[styles.cellNum, TABULAR_NUMS]}>
                {club.historicalBaseline.gd > 0
                  ? `+${club.historicalBaseline.gd}`
                  : club.historicalBaseline.gd}
              </Text>
              <Text style={[styles.ptsText, TABULAR_NUMS]}>
                {club.historicalBaseline.points}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: TOKENS.colors.emerald }]} />
          <Text style={styles.legendText}>Şampiyonlar Ligi</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: TOKENS.colors.amber }]} />
          <Text style={styles.legendText}>Avrupa Kupası</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: TOKENS.colors.danger }]} />
          <Text style={styles.legendText}>Küme Düşme</Text>
        </View>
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
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  th: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  numCol: {
    width: 26,
    textAlign: 'center',
  },
  ptsCol: {
    width: 30,
    textAlign: 'right',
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
    paddingRight: 10,
    minHeight: 46,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  zoneBar: {
    width: 4,
    alignSelf: 'stretch',
    marginRight: 6,
  },
  rankText: {
    width: 24,
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  clubCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 6,
  },
  clubName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  cellNum: {
    width: 26,
    textAlign: 'center',
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  ptsText: {
    width: 30,
    textAlign: 'right',
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
  },
});
