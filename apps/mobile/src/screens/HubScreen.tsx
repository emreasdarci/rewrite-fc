import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getSeasonData } from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface HubScreenProps {
  onOpenMatchPrep: () => void;
  onOpenTransfers: () => void;
}

const NEWS_ITEMS = [
  {
    id: 'n1',
    tag: 'TRANSFER TEKLİFİ',
    tagColor: TOKENS.colors.amber,
    tagBg: TOKENS.colors.amberBg,
    title: 'Avrupa kulübünden 4.2M € teklif',
    body: 'Orta saha rotasyonu için resmi teklif geldi. Yanıt süresi 24 saat.',
    time: '12 dk önce',
  },
  {
    id: 'n2',
    tag: 'SAĞLIK RAPORU',
    tagColor: TOKENS.colors.emeraldSoft,
    tagBg: TOKENS.colors.emeraldBg,
    title: 'İlk 11 tamamen hazır',
    body: 'Hafta içi toparlanma antrenmanı sonrası sakatlık riski %3.0 seviyesine indi.',
    time: '1 sa önce',
  },
  {
    id: 'n3',
    tag: 'BASIN TOPLANTISI',
    tagColor: TOKENS.colors.sky,
    tagBg: TOKENS.colors.skyBg,
    title: 'Derbi öncesi moral +3%',
    body: 'Taraftara güven veren açıklama soyunma odasında olumlu karşılandı.',
    time: '3 sa önce',
  },
] as const;

export function HubScreen({
  onOpenMatchPrep,
  onOpenTransfers,
}: HubScreenProps): React.JSX.Element {
  const season = getSeasonData('2010-11');
  const homeClub = season.clubs[0]!;
  const awayClub = season.clubs[1]!;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Broadcast Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandText}>REWRITE FC</Text>
          <Text style={styles.clubSubtitle}>{homeClub.realName}</Text>
        </View>
        <View style={styles.seasonPill}>
          <View style={styles.liveDot} />
          <Text style={[styles.seasonPillText, TABULAR_NUMS]}>2010/11 • 12. Hafta</Text>
        </View>
      </View>

      {/* Hero Next Match Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.derbyBadge}>
            <Text style={styles.derbyBadgeText}>ZİRVE DERBİSİ</Text>
          </View>
          <Text style={[styles.kickoffText, TABULAR_NUMS]}>Pazar • 20:00</Text>
        </View>

        <View style={styles.matchupRow}>
          <View style={styles.teamCol}>
            <ClubShield
              sourceKey={homeClub.sourceKey}
              primaryColor={homeClub.visuals.primaryColor}
              secondaryColor={homeClub.visuals.secondaryColor}
              pattern={homeClub.visuals.pattern}
              size={58}
            />
            <Text style={styles.teamName} numberOfLines={1}>
              {homeClub.realName}
            </Text>
            <Text style={styles.homeAwayLabel}>EV SAHİBİ</Text>
          </View>

          <View style={styles.vsCol}>
            <Text style={styles.vsText}>VS</Text>
            <Text style={[styles.oddsHint, TABULAR_NUMS]}>6+2+2 Kuralı</Text>
          </View>

          <View style={styles.teamCol}>
            <ClubShield
              sourceKey={awayClub.sourceKey}
              primaryColor={awayClub.visuals.primaryColor}
              secondaryColor={awayClub.visuals.secondaryColor}
              pattern={awayClub.visuals.pattern}
              size={58}
            />
            <Text style={styles.teamName} numberOfLines={1}>
              {awayClub.realName}
            </Text>
            <Text style={styles.homeAwayLabel}>DEPLASMAN</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.ctaButton, pressed && styles.ctaPressed]}
          onPress={onOpenMatchPrep}
        >
          <Text style={styles.ctaText}>MAÇ HAZIRLIĞI</Text>
        </Pressable>
      </View>

      {/* 3-Column KPI Strip */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>LİG SIRASI</Text>
          <Text style={[styles.kpiValue, TABULAR_NUMS, { color: TOKENS.colors.emeraldSoft }]}>
            1.
          </Text>
          <Text style={[styles.kpiSub, TABULAR_NUMS]}>28 Puan</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>BÜTÇE</Text>
          <Text style={[styles.kpiValue, TABULAR_NUMS]}>14.8M €</Text>
          <Text style={[styles.kpiSub, TABULAR_NUMS]}>Maaş %74</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>MORAL</Text>
          <Text style={[styles.kpiValue, TABULAR_NUMS, { color: TOKENS.colors.amberSoft }]}>
            %86
          </Text>
          <Text style={styles.kpiSub}>Çok İyi</Text>
        </View>
      </View>

      {/* Club Feed */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>KULÜP GÜNDEMİ</Text>
        <Pressable onPress={onOpenTransfers} hitSlop={8}>
          <Text style={styles.sectionLink}>Transferlere Git</Text>
        </Pressable>
      </View>

      <View style={styles.feedList}>
        {NEWS_ITEMS.map((item) => (
          <View key={item.id} style={styles.feedCard}>
            <View style={styles.feedTopRow}>
              <View style={[styles.feedTag, { backgroundColor: item.tagBg }]}>
                <Text style={[styles.feedTagText, { color: item.tagColor }]}>
                  {item.tag}
                </Text>
              </View>
              <Text style={styles.feedTime}>{item.time}</Text>
            </View>
            <Text style={styles.feedTitle}>{item.title}</Text>
            <Text style={styles.feedBody}>{item.body}</Text>
          </View>
        ))}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  clubSubtitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  seasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.emerald,
  },
  seasonPillText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  derbyBadge: {
    backgroundColor: TOKENS.colors.amberBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  derbyBadgeText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  kickoffText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  matchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  teamName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  homeAwayLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  vsCol: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  vsText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  oddsHint: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  ctaButton: {
    minHeight: 46,
    backgroundColor: TOKENS.colors.emerald,
    borderRadius: TOKENS.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: {
    opacity: 0.88,
  },
  ctaText: {
    color: '#062116',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  kpiLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  kpiValue: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  kpiSub: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  sectionLink: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  feedList: {
    gap: TOKENS.spacing.sm,
  },
  feedCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: 6,
  },
  feedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feedTag: {
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  feedTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  feedTime: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
  },
  feedTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  feedBody: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
