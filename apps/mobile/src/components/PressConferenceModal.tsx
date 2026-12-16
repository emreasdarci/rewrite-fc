import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface PressConferenceModalProps {
  visible: boolean;
  clubName: string;
  opponentName: string;
  seasonKey: string;
  onComplete: (moraleDelta: number, summary: string) => void;
  onClose: () => void;
}

type GestureKey = 'CALM' | 'SMILE' | 'OPEN_ARMS' | 'FIRM';

interface PressQuestion {
  id: string;
  reporter: string;
  outlet: string;
  question: string;
  options: ReadonlyArray<{
    tone: 'POZİTİF' | 'TEMKİNLİ' | 'SERT';
    text: string;
    moraleDelta: number;
    reaction: string;
  }>;
}

const GESTURES: ReadonlyArray<{ key: GestureKey; label: string }> = [
  { key: 'CALM', label: 'Sakin' },
  { key: 'SMILE', label: 'Gülümse' },
  { key: 'OPEN_ARMS', label: 'Ellerini Aç' },
  { key: 'FIRM', label: 'Sert Bak' },
];

export function PressConferenceModal({
  visible,
  clubName,
  opponentName,
  seasonKey,
  onComplete,
  onClose,
}: PressConferenceModalProps): React.JSX.Element {
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [gesture, setGesture] = useState<GestureKey>('SMILE');
  const [atmosphere, setAtmosphere] = useState<number>(62);
  const [totalMorale, setTotalMorale] = useState<number>(0);
  const [lastReaction, setLastReaction] = useState<string | null>(null);

  const questions: PressQuestion[] = [
    {
      id: 'q1',
      reporter: 'Kerem Aydın',
      outlet: 'Süper Spor',
      question: `${seasonKey} sezonunda ${clubName} kadrosunun şu anki form durumundan memnun musunuz?`,
      options: [
        {
          tone: 'POZİTİF',
          text: 'Oyuncularıma güvenim tam. Sahada bunu gösterecek kaliteye sahibiz.',
          moraleDelta: 3,
          reaction: 'Kadro ve taraftar açıklamadan büyük moral buldu.',
        },
        {
          tone: 'TEMKİNLİ',
          text: 'Henüz yolun başındayız. Herkes formasını antrenmanda hak etmek zorunda.',
          moraleDelta: 1,
          reaction: 'Basın dengeli yaklaşımı olumlu karşıladı.',
        },
        {
          tone: 'SERT',
          text: 'Eksiklerimiz var ve transfer döneminde gereken hamleleri yapacağız.',
          moraleDelta: -1,
          reaction: 'Soyunma odasında rekabet gerilimi yükseldi.',
        },
      ],
    },
    {
      id: 'q2',
      reporter: 'Selin Karaca',
      outlet: 'Tribün TV',
      question: `${opponentName} karşısında nasıl bir oyun planı izleyeceksiniz?`,
      options: [
        {
          tone: 'POZİTİF',
          text: 'Önde baskı yapan, taraftarı ayağa kaldıran cesur bir futbol oynayacağız.',
          moraleDelta: 2,
          reaction: 'Taraftarlar hücum futbolu sözünü alkışladı.',
        },
        {
          tone: 'TEMKİNLİ',
          text: 'Rakibe saygı duyuyoruz ama disiplinli kalarak 3 puanı hedefliyoruz.',
          moraleDelta: 2,
          reaction: 'Taktik olgunluk basında takdir topladı.',
        },
        {
          tone: 'SERT',
          text: 'Rakibin ne yaptığı bizi ilgilendirmiyor, sahaya çıkıp kazanacağız.',
          moraleDelta: 1,
          reaction: 'Derbi öncesi iddialı sözler manşetlere taşındı.',
        },
      ],
    },
  ];

  const currentQ = questions[questionIdx];
  const reporters = [
    { name: 'Kerem Aydın', outlet: 'Süper Spor', mood: atmosphere >= 60 ? 'Olumlu' : 'Temkinli' },
    { name: 'Selin Karaca', outlet: 'Tribün TV', mood: atmosphere >= 65 ? 'Destekleyici' : 'Nötr' },
    { name: 'Murat Demir', outlet: 'Maç Analiz', mood: atmosphere >= 55 ? 'İlgili' : 'Gergin' },
  ];

  const handleAnswer = (moraleDelta: number, reaction: string) => {
    const gestureBonus = gesture === 'SMILE' ? 1 : gesture === 'FIRM' ? 0 : 0;
    const nextMorale = totalMorale + moraleDelta + gestureBonus;
    const nextAtmo = Math.max(20, Math.min(98, atmosphere + moraleDelta * 4));
    setTotalMorale(nextMorale);
    setAtmosphere(nextAtmo);
    setLastReaction(reaction);

    if (questionIdx + 1 < questions.length) {
      setQuestionIdx((prev) => prev + 1);
    } else {
      onComplete(
        nextMorale,
        `Basın toplantısı tamamlandı (Moral ${nextMorale >= 0 ? `+${nextMorale}` : nextMorale}%).`,
      );
      setQuestionIdx(0);
      setTotalMorale(0);
      setLastReaction(null);
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Top Bar */}
            <View style={styles.topBar}>
              <View>
                <Text style={styles.eyebrow}>BASIN TOPLANTISI SALONU</Text>
                <Text style={styles.title}>{clubName} • Medya Oturumu</Text>
              </View>
              <View style={styles.atmoBadge}>
                <Text style={styles.atmoLabel}>ATMOSFER</Text>
                <Text style={[styles.atmoVal, TABULAR_NUMS]}>%{atmosphere}</Text>
              </View>
            </View>

            {/* Journalist Attendance Strip */}
            <View style={styles.reporterRow}>
              {reporters.map((r) => (
                <View key={r.name} style={styles.reporterCard}>
                  <Text style={styles.reporterName} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={styles.reporterOutlet} numberOfLines={1}>
                    {r.outlet}
                  </Text>
                  <View style={styles.moodPill}>
                    <Text style={styles.moodText}>{r.mood}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Question Card */}
            {currentQ && (
              <View style={styles.questionBox}>
                <Text style={styles.qMeta}>
                  SORU {questionIdx + 1}/{questions.length} • {currentQ.reporter} ({currentQ.outlet})
                </Text>
                <Text style={styles.qText}>“{currentQ.question}”</Text>
              </View>
            )}

            {lastReaction && (
              <View style={styles.reactionBanner}>
                <Text style={styles.reactionText}>✓ {lastReaction}</Text>
              </View>
            )}

            {/* Body Language / Gesture Strip */}
            <Text style={styles.sectionLabel}>BEDEN DİLİ / TAVIR</Text>
            <View style={styles.gestureRow}>
              {GESTURES.map((g) => {
                const active = gesture === g.key;
                return (
                  <Pressable
                    key={g.key}
                    style={[styles.gestureChip, active && styles.gestureChipActive]}
                    onPress={() => setGesture(g.key)}
                  >
                    <Text style={[styles.gestureText, active && styles.gestureTextActive]}>
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 3 Response Cards */}
            <Text style={styles.sectionLabel}>YANIT SEÇENEKLERİ</Text>
            <View style={styles.optionsCol}>
              {currentQ?.options.map((opt) => (
                <Pressable
                  key={opt.tone}
                  style={styles.optionCard}
                  onPress={() => handleAnswer(opt.moraleDelta, opt.reaction)}
                >
                  <View style={styles.optionHeader}>
                    <Text
                      style={[
                        styles.optionTone,
                        opt.tone === 'POZİTİF'
                          ? { color: TOKENS.colors.emerald }
                          : opt.tone === 'TEMKİNLİ'
                            ? { color: TOKENS.colors.gold }
                            : { color: TOKENS.colors.danger },
                      ]}
                    >
                      {opt.tone}
                    </Text>
                    <Text style={styles.optionArrow}>Yanıtla →</Text>
                  </View>
                  <Text style={styles.optionText}>{opt.text}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>Toplantıdan Ayrıl (Yorum Yok)</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,8,15,0.86)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: TOKENS.colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 18,
    maxHeight: '90%',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 2,
  },
  atmoBadge: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.3)',
    alignItems: 'center',
  },
  atmoLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
  },
  atmoVal: {
    color: TOKENS.colors.emerald,
    fontSize: 14,
    fontWeight: '900',
  },
  reporterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  reporterCard: {
    flex: 1,
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  reporterName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  reporterOutlet: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    marginTop: 1,
  },
  moodPill: {
    marginTop: 6,
    backgroundColor: TOKENS.colors.bgSoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  moodText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 9,
    fontWeight: '800',
  },
  questionBox: {
    backgroundColor: 'rgba(99,102,241,0.16)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(129,140,248,0.35)',
    marginBottom: 12,
  },
  qMeta: {
    color: '#A5B4FC',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 6,
  },
  qText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  reactionBanner: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 10,
    padding: 9,
    marginBottom: 10,
  },
  reactionText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '700',
  },
  sectionLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 4,
  },
  gestureRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  gestureChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureChipActive: {
    backgroundColor: TOKENS.colors.goldBg,
    borderColor: TOKENS.colors.gold,
  },
  gestureText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  gestureTextActive: {
    color: TOKENS.colors.gold,
  },
  optionsCol: {
    gap: 8,
    marginBottom: 14,
  },
  optionCard: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  optionTone: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  optionArrow: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  optionText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  closeBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  closeText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
});
