import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  getSeasonRule,
  selectInternationalCallUps,
  type KeyPlayer,
} from '@rewrite-fc/engine';
import { PlayerProfileModal } from '../components/PlayerProfileModal';
import { resolveManagedClub } from '../store/careerStore';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface SquadScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
}

function getPositionBadgeColors(pos: string): { bg: string; text: string } {
  const upper = pos.toUpperCase();
  if (upper === 'GK') {
    return { bg: TOKENS.colors.amberBg, text: TOKENS.colors.amberSoft };
  }
  if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'DEF'].includes(upper)) {
    return { bg: TOKENS.colors.skyBg, text: TOKENS.colors.sky };
  }
  if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(upper)) {
    return { bg: TOKENS.colors.emeraldBg, text: TOKENS.colors.emeraldSoft };
  }
  return { bg: TOKENS.colors.roseBg, text: TOKENS.colors.rose };
}

export function SquadScreen({
  seasonKey,
  selectedClubSourceKey,
}: SquadScreenProps): React.JSX.Element {
  const { managedClub: club } = resolveManagedClub(seasonKey, selectedClubSourceKey);
  const rule = getSeasonRule(seasonKey);
  const [selectedPlayer, setSelectedPlayer] = useState<KeyPlayer | null>(null);

  const foreignOnPitch = club.keyPlayers.filter((p) => p.isForeign).length;
  const maxOnPitch = rule.foreignRule.onPitchMax;

  const intlReport = useMemo(() => {
    const candidates = club.keyPlayers.map((p) => ({
      id: p.sourceKey,
      clubId: club.sourceKey,
      displayName: p.realName,
      position: p.position,
      overall: p.overall,
      isForeign: p.isForeign,
    }));
    return selectInternationalCallUps(candidates, 1, 35, 201011);
  }, [club]);

  const calledIds = useMemo(
    () => new Set(intlReport.calledUp.map((c) => c.playerId)),
    [intlReport],
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header + Live Foreign Quota Pill */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Kadro</Text>
          <Text style={styles.subtitle}>
            {club.realName} • {rule.foreignRule.label}
          </Text>
        </View>
        <View
          style={[
            styles.quotaPill,
            foreignOnPitch > maxOnPitch
              ? { borderColor: TOKENS.colors.danger, backgroundColor: TOKENS.colors.dangerBg }
              : { borderColor: TOKENS.colors.emerald, backgroundColor: TOKENS.colors.emeraldBg },
          ]}
        >
          <Text
            style={[
              styles.quotaText,
              TABULAR_NUMS,
              {
                color:
                  foreignOnPitch > maxOnPitch
                    ? TOKENS.colors.danger
                    : TOKENS.colors.emeraldSoft,
              },
            ]}
          >
            Sahada Yabancı: {Math.min(foreignOnPitch, maxOnPitch)}/{maxOnPitch}
          </Text>
        </View>
      </View>

      {/* International Break Banner */}
      <View style={styles.intlBanner}>
        <Text style={styles.intlBannerTitle}>
          MİLLİ TAKIM ARASI RAPORU • Takımınızdan {intlReport.calledUp.length} oyuncu milli takıma gitti
        </Text>
      </View>

      {/* Player List */}
      <View style={styles.listCard}>
        {club.keyPlayers.map((player, idx) => {
          const posStyle = getPositionBadgeColors(player.position);
          const fitness = Math.max(76, 98 - (idx % 5) * 4);
          const moraleHigh = idx % 3 !== 2;

          return (
            <Pressable
              key={player.sourceKey}
              style={[
                styles.playerRow,
                idx > 0 && styles.playerRowBorder,
              ]}
              onPress={() => setSelectedPlayer(player)}
            >
              {/* Position Badge */}
              <View style={[styles.posBadge, { backgroundColor: posStyle.bg }]}>
                <Text style={[styles.posText, { color: posStyle.text }]}>
                  {player.position}
                </Text>
              </View>

              {/* Name + Foreign/Domestic Pill + Fitness Bar */}
              <View style={styles.infoCol}>
                <View style={styles.nameRow}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.realName}
                  </Text>
                  <View
                    style={[
                      styles.natPill,
                      player.isForeign ? styles.natForeign : styles.natDomestic,
                    ]}
                  >
                    <Text
                      style={[
                        styles.natText,
                        {
                          color: player.isForeign
                            ? TOKENS.colors.amberSoft
                            : TOKENS.colors.emeraldSoft,
                        },
                      ]}
                    >
                      {player.isForeign ? 'YAB' : 'YER'}
                    </Text>
                  </View>
                  {calledIds.has(player.sourceKey) && (
                    <View style={styles.intlPill}>
                      <Text style={styles.intlPillText}>MİLLİ</Text>
                    </View>
                  )}
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.fitnessTrack}>
                    <View
                      style={[
                        styles.fitnessFill,
                        {
                          width: `${fitness}%`,
                          backgroundColor:
                            fitness >= 85 ? TOKENS.colors.emerald : TOKENS.colors.amber,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.fitnessText, TABULAR_NUMS]}>%{fitness}</Text>
                  <View
                    style={[
                      styles.moraleDot,
                      {
                        backgroundColor: moraleHigh
                          ? TOKENS.colors.emerald
                          : TOKENS.colors.amber,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* OVR Badge */}
              <View style={styles.ovrBadge}>
                <Text style={[styles.ovrText, TABULAR_NUMS]}>{player.overall}</Text>
                <Text style={styles.ovrLabel}>OVR</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <PlayerProfileModal
        player={selectedPlayer}
        clubName={club.realName}
        clubVisuals={club.visuals}
        onClose={() => setSelectedPlayer(null)}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
  quotaPill: {
    borderWidth: 1,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  quotaText: {
    fontSize: 11,
    fontWeight: '800',
  },
  listCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 12,
    minHeight: 60,
    gap: 12,
  },
  playerRowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  posBadge: {
    width: 42,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posText: {
    fontSize: 11,
    fontWeight: '800',
  },
  infoCol: {
    flex: 1,
    gap: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  natPill: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  natForeign: {
    backgroundColor: TOKENS.colors.amberBg,
  },
  natDomestic: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  natText: {
    fontSize: 9,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fitnessTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  fitnessFill: {
    height: '100%',
    borderRadius: 3,
  },
  fitnessText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    width: 34,
  },
  moraleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ovrBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ovrText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
  ovrLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 8,
    fontWeight: '800',
  },
  intlBanner: {
    backgroundColor: TOKENS.colors.skyBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.sky,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  intlBannerTitle: {
    color: TOKENS.colors.sky,
    fontSize: 12,
    fontWeight: '800',
  },
  intlPill: {
    backgroundColor: TOKENS.colors.skyBg,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  intlPillText: {
    color: TOKENS.colors.sky,
    fontSize: 9,
    fontWeight: '900',
  },
});
