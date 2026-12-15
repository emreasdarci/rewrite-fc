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
  PRESS_CONFERENCE_TEMPLATES,
  QUICK_REACTIONS,
  type QuickReaction,
} from '@rewrite-fc/engine';
import { COLORS } from '../theme/colors';

export interface SocialComplianceScreenProps {
  nextMatchdayUtc?: string;
  onBlockUser?: (userId: string) => void;
  onReportUser?: (userId: string, reason: string) => void;
  onDeleteAccount?: () => void;
}

export function SocialComplianceScreen({
  nextMatchdayUtc = '2026-12-16T18:00:00.000Z',
  onBlockUser,
  onReportUser,
  onDeleteAccount,
}: SocialComplianceScreenProps): React.JSX.Element {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    PRESS_CONFERENCE_TEMPLATES[0]?.id ?? 'pc-01',
  );
  const [selectedReaction, setSelectedReaction] = useState<QuickReaction>(
    QUICK_REACTIONS[0],
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  const localMatchTime = new Date(nextMatchdayUtc).toLocaleString();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Scheduled Daily Matchday (UTC -> Local) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>NEXT SCHEDULED MATCHDAY (LOCAL TIME)</Text>
          <Text style={styles.localTimeText}>{localMatchTime}</Text>
        </View>

        {/* Press Conference Templates */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>PRESS CONFERENCE TEMPLATES</Text>
          <View style={styles.list}>
            {PRESS_CONFERENCE_TEMPLATES.map((tpl) => {
              const active = tpl.id === selectedTemplateId;
              return (
                <Pressable
                  key={tpl.id}
                  style={[styles.templateBtn, active && styles.templateBtnActive]}
                  onPress={() => {
                    setSelectedTemplateId(tpl.id);
                    setStatusMessage(`Basın açıklaması seçildi (${tpl.category}).`);
                  }}
                >
                  <Text style={styles.templateText}>{tpl.textTr}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 12 }]}>QUICK REACTIONS</Text>
          <View style={styles.reactionRow}>
            {QUICK_REACTIONS.map((reaction) => {
              const active = reaction === selectedReaction;
              return (
                <Pressable
                  key={reaction}
                  style={[styles.reactionChip, active && styles.reactionChipActive]}
                  onPress={() => setSelectedReaction(reaction)}
                >
                  <Text style={styles.reactionText}>{reaction}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Store UGC Compliance Controls (Block, Report, Account Deletion) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>SAFETY & ACCOUNT CONTROLS</Text>
          <View style={styles.safetyRow}>
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => {
                onBlockUser?.('sample-opponent-id');
                setStatusMessage('Kullanıcı engellendi.');
              }}
            >
              <Text style={styles.secondaryBtnText}>Block Manager</Text>
            </Pressable>

            <Pressable
              style={styles.secondaryBtn}
              onPress={() => {
                onReportUser?.('sample-opponent-id', 'ABUSE');
                setStatusMessage('Şikayet kaydedildi.');
              }}
            >
              <Text style={styles.secondaryBtnText}>Report Abuse</Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.dangerBtn}
            onPress={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                setStatusMessage('Hesabı kalıcı olarak silmek için tekrar dokunun.');
              } else {
                onDeleteAccount?.();
                setStatusMessage('Hesap silme talebi işlendi.');
              }
            }}
          >
            <Text style={styles.dangerBtnText}>
              {confirmDelete ? 'Confirm Permanent Account Deletion' : 'Delete My Account'}
            </Text>
          </Pressable>

          {statusMessage !== null && (
            <Text style={styles.statusText}>{statusMessage}</Text>
          )}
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
    marginBottom: 8,
  },
  localTimeText: {
    color: COLORS.positive,
    fontSize: 16,
    fontWeight: '800',
  },
  list: {
    gap: 8,
  },
  templateBtn: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  templateBtnActive: {
    borderColor: COLORS.positive,
  },
  templateText: {
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  reactionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reactionChip: {
    backgroundColor: COLORS.background,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reactionChipActive: {
    borderColor: COLORS.amber,
  },
  reactionText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  safetyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.amber,
  },
  secondaryBtnText: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
  },
  dangerBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  dangerBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  statusText: {
    color: COLORS.positive,
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
});
