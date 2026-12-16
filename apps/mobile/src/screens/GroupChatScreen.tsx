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
  checkTurkishProfanity,
  computeEscalatingMuteDurationMs,
} from '@rewrite-fc/engine';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

interface ChatMessageItem {
  id: string;
  sender: string;
  text: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMessageItem[] = [
  { id: 'm1', sender: 'ahmet_td', text: 'Derbi öncesi kadrolar hazır mı?', time: '19:42' },
  { id: 'm2', sender: 'mehmet_gs', text: 'İlk 11 kilitli, iyi olan kazansın!', time: '19:44' },
];

export function GroupChatScreen(): React.JSX.Element {
  const [messages, setMessages] = useState<ChatMessageItem[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState<string>('');
  const [strikes, setStrikes] = useState<number>(0);
  const [mutedUntilMs, setMutedUntilMs] = useState<number | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<Record<string, boolean>>({});

  const now = Date.now();
  const isMuted = mutedUntilMs !== null && now < mutedUntilMs;
  const remainingMinutes = isMuted
    ? Math.max(1, Math.ceil((mutedUntilMs - now) / 60_000))
    : 0;

  const handleSend = (): void => {
    if (isMuted || draft.trim().length === 0) return;

    // Client-side Turkish profanity & evasion check BEFORE E2EE encryption
    const check = checkTurkishProfanity(draft);
    if (check.blocked) {
      const nextStrikes = strikes + 1;
      setStrikes(nextStrikes);
      const muteMs = computeEscalatingMuteDurationMs(nextStrikes);
      if (muteMs > 0) {
        setMutedUntilMs(Date.now() + muteMs);
        setWarning(
          `Uygunsuz içerik tespit edildi (İhlal #${nextStrikes}). Sohbet erişimin geçici olarak kısıtlandı.`,
        );
      } else {
        setWarning(
          `Uygunsuz dil tespit edildi (Uyarı ${nextStrikes}/2). 3. ihlalde 1 saat susturma uygulanır.`,
        );
      }
      setDraft('');
      return;
    }

    setWarning(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${prev.length + 1}`,
        sender: 'Sen',
        text: draft.trim(),
        time: 'Şimdi',
      },
    ]);
    setDraft('');
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>Grup Sohbeti</Text>
        <View style={styles.e2eeBadge}>
          <Text style={styles.e2eeText}>🔒 Uçtan Uca Şifreli</Text>
        </View>
      </View>

      {isMuted && (
        <View style={styles.muteBanner}>
          <Text style={[styles.muteText, TABULAR_NUMS]}>
            Susturuldun (İhlal #{strikes}) • Kalan süre: ~{remainingMinutes} dk
          </Text>
        </View>
      )}

      {warning !== null && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>{warning}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.feed}>
        {messages
          .filter((m) => !blockedUsers[m.sender])
          .map((m) => (
            <View key={m.id} style={styles.msgCard}>
              <View style={styles.msgTop}>
                <Text style={styles.sender}>{m.sender}</Text>
                <Text style={[styles.time, TABULAR_NUMS]}>{m.time}</Text>
              </View>
              <Text style={styles.msgText}>{m.text}</Text>
              {m.sender !== 'Sen' && (
                <View style={styles.ugcRow}>
                  <Pressable
                    onPress={() =>
                      setBlockedUsers((prev) => ({ ...prev, [m.sender]: true }))
                    }
                  >
                    <Text style={styles.ugcAction}>Engelle</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setWarning(`${m.sender} kullanıcısının mesajı moderasyona bildirildi.`)
                    }
                  >
                    <Text style={styles.ugcAction}>Şikayet Et</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder={isMuted ? 'Susturma süresince mesaj gönderilemez' : 'Şifreli mesaj yaz...'}
          placeholderTextColor={TOKENS.colors.textMuted}
          editable={!isMuted}
        />
        <Pressable
          style={[styles.sendBtn, isMuted && { opacity: 0.45 }]}
          disabled={isMuted}
          onPress={handleSend}
        >
          <Text style={styles.sendText}>GÖNDER</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: TOKENS.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.border,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  e2eeBadge: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  e2eeText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  muteBanner: {
    backgroundColor: TOKENS.colors.dangerBg,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.danger,
    padding: 10,
  },
  muteText: {
    color: TOKENS.colors.danger,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  warningBanner: {
    backgroundColor: TOKENS.colors.amberBg,
    padding: 10,
  },
  warningText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  feed: {
    padding: TOKENS.spacing.md,
    gap: 10,
  },
  msgCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 6,
  },
  msgTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sender: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  time: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
  },
  msgText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
  },
  ugcRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 4,
  },
  ugcAction: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  inputBar: {
    flexDirection: 'row',
    gap: 8,
    padding: TOKENS.spacing.sm,
    backgroundColor: TOKENS.colors.card,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    paddingHorizontal: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
  },
  sendBtn: {
    minWidth: 78,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: {
    color: '#062116',
    fontSize: 12,
    fontWeight: '900',
  },
});
