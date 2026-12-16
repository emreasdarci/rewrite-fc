import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getSeasonData } from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface LobbyClubLock {
  clubSourceKey: string;
  ownerUsername: string;
}

export interface GroupLobbyScreenProps {
  seasonKey: string;
  mode: 'solo' | 'group';
  inviteCode?: string;
  currentUsername: string;
  /** Only real claimed human clubs from the server — starts empty (zero pre-reserved clubs!) */
  claimedByOthers?: readonly LobbyClubLock[];
  onStartSeason: (selectedClubSourceKey: string) => void;
}

export function GroupLobbyScreen({
  seasonKey,
  mode,
  inviteCode = 'RF0001',
  currentUsername,
  claimedByOthers = [],
  onStartSeason,
}: GroupLobbyScreenProps): React.JSX.Element {
  const season = getSeasonData(seasonKey);
  const [myClubKey, setMyClubKey] = useState<string | null>(null);

  const lockedMap = new Map(
    claimedByOthers.map((entry) => [entry.clubSourceKey, entry.ownerUsername]),
  );

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Lobby Header */}
        <View style={styles.headerCard}>
          <View>
            <Text style={styles.eyebrow}>
              {mode === 'solo' ? 'TEK OYUNCULU KARİYER' : 'GRUP LOBİSİ'} • {seasonKey}
            </Text>
            <Text style={styles.title}>Kulübünü Seç</Text>
          </View>
          {mode === 'group' && (
            <View style={styles.codeBadge}>
              <Text style={styles.codeLabel}>DAVET KODU</Text>
              <Text style={[styles.codeValue, TABULAR_NUMS]}>{inviteCode}</Text>
            </View>
          )}
        </View>

        {/* Joined Human Managers (Zero mock bots) */}
        <View style={styles.membersCard}>
          <Text style={styles.sectionLabel}>LOBİDEKİ MENAJERLER</Text>
          <View style={styles.memberRow}>
            <Text style={styles.memberName}>{currentUsername} (Kurucu)</Text>
            <View style={styles.readyPill}>
              <Text style={styles.readyText}>
                {myClubKey ? 'HAZIR' : 'KULÜP SEÇİYOR'}
              </Text>
            </View>
          </View>
          {claimedByOthers.map((m) => (
            <View key={m.clubSourceKey} style={styles.memberRow}>
              <Text style={styles.memberName}>{m.ownerUsername}</Text>
              <View style={styles.readyPill}>
                <Text style={styles.readyText}>HAZIR</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 100% Open Club Picker (zero pre-reserved teams) */}
        <Text style={styles.sectionLabel}>
          TÜM KULÜPLER AÇIK ({season.clubs.length} TAKIM) — SEÇİLMEYENLER BAŞLATINCA AI OLUR
        </Text>
        <View style={styles.clubList}>
          {season.clubs.map((club) => {
            const isMine = club.sourceKey === myClubKey;
            const lockedOwner = lockedMap.get(club.sourceKey);
            const lockedByOther = lockedOwner !== undefined;
            const budgetM = (Number(club.budgetMinor) / 10_000_000).toFixed(1);

            return (
              <Pressable
                key={club.sourceKey}
                disabled={lockedByOther}
                style={[
                  styles.clubRow,
                  isMine && styles.clubRowMine,
                  lockedByOther && styles.clubRowLocked,
                ]}
                onPress={() => setMyClubKey(club.sourceKey)}
              >
                <ClubShield
                  sourceKey={club.sourceKey}
                  primaryColor={club.visuals.primaryColor}
                  secondaryColor={club.visuals.secondaryColor}
                  pattern={club.visuals.pattern}
                  size={34}
                />

                <View style={styles.clubInfo}>
                  <Text style={styles.clubName}>{club.realName}</Text>
                  <Text style={[styles.clubMeta, TABULAR_NUMS]}>
                    İtibar {club.reputation} • Bütçe {budgetM}M €
                  </Text>
                </View>

                {lockedByOther ? (
                  <View style={styles.lockedPill}>
                    <Text style={styles.lockedText}>🔒 {lockedOwner}</Text>
                  </View>
                ) : isMine ? (
                  <View style={styles.minePill}>
                    <Text style={styles.mineText}>SEÇİLDİ</Text>
                  </View>
                ) : (
                  <Text style={styles.pickHint}>Seç</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.startBtn, !myClubKey && { opacity: 0.45 }]}
          disabled={!myClubKey}
          onPress={() => {
            if (myClubKey) onStartSeason(myClubKey);
          }}
        >
          <Text style={styles.startBtnText}>
            {myClubKey ? 'TRANSFER DÖNEMİNE GEÇ' : 'ÖNCE BİR KULÜP SEÇİN'}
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
  headerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 14,
  },
  eyebrow: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  codeBadge: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.amber,
  },
  codeLabel: {
    color: TOKENS.colors.amberSoft,
    fontSize: 9,
    fontWeight: '800',
  },
  codeValue: {
    color: TOKENS.colors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  membersCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 14,
    gap: 8,
  },
  sectionLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  readyPill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  readyText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '800',
  },
  clubList: {
    gap: 8,
  },
  clubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    minHeight: 60,
  },
  clubRowMine: {
    borderColor: TOKENS.colors.emerald,
    backgroundColor: '#112625',
  },
  clubRowLocked: {
    opacity: 0.55,
  },
  clubInfo: {
    flex: 1,
  },
  clubName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  clubMeta: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  lockedPill: {
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  lockedText: {
    color: TOKENS.colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  minePill: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  mineText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '900',
  },
  pickHint: {
    color: TOKENS.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  startBtn: {
    minHeight: 48,
    borderRadius: TOKENS.radius.md,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  startBtnText: {
    color: '#062116',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
