import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScheduleConfig, ScheduleMode } from '@rewrite-fc/engine';
import { GroupChatScreen } from './GroupChatScreen';
import { HealthTrainingScreen } from './HealthTrainingScreen';
import { LeagueScreen } from './LeagueScreen';
import { SocialComplianceScreen } from './SocialComplianceScreen';
import { TOKENS } from '../theme/tokens';

export interface MoreScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  scheduleMode: ScheduleMode;
  scheduleConfig: ScheduleConfig;
  reduceMotion: boolean;
  onToggleReduceMotion: () => void;
  onChangeSeason: () => void;
  onLogout: () => void;
}

type SubView = 'menu' | 'league' | 'health' | 'chat' | 'social';

export function MoreScreen({
  seasonKey,
  selectedClubSourceKey,
  scheduleMode,
  scheduleConfig,
  reduceMotion,
  onToggleReduceMotion,
  onChangeSeason,
  onLogout,
}: MoreScreenProps): React.JSX.Element {
  const [subView, setSubView] = useState<SubView>('menu');

  if (subView !== 'menu') {
    return (
      <View style={styles.root}>
        <View style={styles.subHeader}>
          <Pressable style={styles.backBtn} onPress={() => setSubView('menu')}>
            <Text style={styles.backText}>← Daha Fazla</Text>
          </Pressable>
        </View>
        {subView === 'league' && (
          <LeagueScreen
            seasonKey={seasonKey}
            selectedClubSourceKey={selectedClubSourceKey}
            scheduleMode={scheduleMode}
            scheduleConfig={scheduleConfig}
          />
        )}
        {subView === 'health' && (
          <HealthTrainingScreen
            seasonKey={seasonKey}
            selectedClubSourceKey={selectedClubSourceKey}
          />
        )}
        {subView === 'chat' && <GroupChatScreen />}
        {subView === 'social' && <SocialComplianceScreen />}
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Daha Fazla</Text>
        <Text style={styles.subtitle}>Lig, Sağlık, Grup Sohbeti ve Ayarlar</Text>
      </View>

      <View style={styles.card}>
        <Pressable style={styles.row} onPress={() => setSubView('league')}>
          <View>
            <Text style={styles.rowTitle}>Lig Puan Durumu & Fikstür</Text>
            <Text style={styles.rowSub}>{seasonKey} sezonu sıralaması ve averaj kuralları</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable style={[styles.row, styles.rowBorder]} onPress={() => setSubView('health')}>
          <View>
            <Text style={styles.rowTitle}>Sağlık & Bireysel Antrenman</Text>
            <Text style={styles.rowSub}>Yorgunluk, sakatlık riski ve bireysel odak</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable style={[styles.row, styles.rowBorder]} onPress={() => setSubView('chat')}>
          <View>
            <Text style={styles.rowTitle}>Grup Sohbeti (E2EE)</Text>
            <Text style={styles.rowSub}>Uçtan uca şifreli lig içi sohbet</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable style={[styles.row, styles.rowBorder]} onPress={() => setSubView('social')}>
          <View>
            <Text style={styles.rowTitle}>Basın Toplantısı & Güvenlik (UGC)</Text>
            <Text style={styles.rowSub}>Şablon açıklamalar, engelleme, şikayet ve hesap silme</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Pressable style={styles.row} onPress={onToggleReduceMotion}>
          <View>
            <Text style={styles.rowTitle}>Hareketi Azalt (Reduce Motion)</Text>
            <Text style={styles.rowSub}>Sinematik ve geçiş animasyonlarını sadeleştir</Text>
          </View>
          <View style={[styles.togglePill, reduceMotion && styles.togglePillOn]}>
            <Text style={[styles.toggleText, reduceMotion && styles.toggleTextOn]}>
              {reduceMotion ? 'AÇIK' : 'KAPALI'}
            </Text>
          </View>
        </Pressable>

        <Pressable style={[styles.row, styles.rowBorder]} onPress={onChangeSeason}>
          <Text style={styles.rowTitle}>Sezon / Kulüp Seçimine Dön</Text>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable style={[styles.row, styles.rowBorder]} onPress={onLogout}>
          <Text style={[styles.rowTitle, { color: TOKENS.colors.danger }]}>Oturumu Kapat</Text>
          <Text style={[styles.arrow, { color: TOKENS.colors.danger }]}>›</Text>
        </Pressable>
      </View>
    </ScrollView>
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
  subHeader: {
    backgroundColor: TOKENS.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backBtn: {
    minHeight: 40,
    justifyContent: 'center',
  },
  backText: {
    color: TOKENS.colors.emerald,
    fontSize: 13,
    fontWeight: '800',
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
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 56,
    gap: 10,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  rowTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  arrow: {
    color: TOKENS.colors.textMuted,
    fontSize: 22,
    fontWeight: '700',
  },
  togglePill: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  togglePillOn: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  toggleText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  toggleTextOn: {
    color: TOKENS.colors.emerald,
  },
});
