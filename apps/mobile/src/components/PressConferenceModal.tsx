import React, { useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { DynamicPressQuestion } from '@rewrite-fc/engine';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface PressConferenceModalProps {
  visible: boolean;
  clubName: string;
  opponentName: string;
  seasonKey: string;
  dynamicQuestions?: readonly DynamicPressQuestion[];
  reduceMotion?: boolean;
  onComplete: (moraleDelta: number, summary: string, newspaperHeadline?: string) => void;
  onClose: () => void;
}

type GestureKey = 'CALM' | 'SMILE' | 'OPEN_ARMS' | 'FIRM';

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
  dynamicQuestions,
  reduceMotion = false,
  onComplete,
  onClose,
}: PressConferenceModalProps): React.JSX.Element {
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [gesture, setGesture] = useState<GestureKey>('SMILE');
  const [boardTrust, setBoardTrust] = useState<number>(72);
  const [fanTrust, setFanTrust] = useState<number>(76);
  const [totalMorale, setTotalMorale] = useState<number>(0);
  const [finalHeadline, setFinalHeadline] = useState<string | null>(null);

  const flashOpacity = useRef(new Animated.Value(0)).current;

  const triggerCameraFlash = () => {
    if (reduceMotion) return;
    flashOpacity.setValue(0.65);
    Animated.timing(flashOpacity, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const fallbackQuestions: DynamicPressQuestion[] = [
    {
      id: 'q1',
      reporter: 'Kerem Aydın',
      outlet: 'REWRITE SPOR',
      questionTr: `${seasonKey} sezonunda ${clubName} kadrosunun şu anki form durumundan memnun musunuz?`,
      options: [
        {
          tone: 'POZİTİF',
          textTr: 'Oyuncularıma güvenim tam. Sahada bunu gösterecek kaliteye sahibiz.',
          boardDelta: 2,
          fanDelta: 3,
          moraleDelta: 3,
          headlineSnippetTr: 'HOCADAN KADROYA TAM GÜVEN!',
        },
        {
          tone: 'TEMKİNLİ',
          textTr: 'Henüz yolun başındayız. Herkes formasını antrenmanda hak etmek zorunda.',
          boardDelta: 2,
          fanDelta: 1,
          moraleDelta: 1,
          headlineSnippetTr: 'FORMALAR ANTRENMANDA KAZANILIR',
        },
        {
          tone: 'SERT',
          textTr: 'Eksiklerimiz var ve gereken hamleleri yapacağız.',
          boardDelta: 0,
          fanDelta: 1,
          moraleDelta: -1,
          headlineSnippetTr: 'KULÜPTE REKABET ÇANLARI!',
        },
      ],
    },
    {
      id: 'q2',
      reporter: 'Selin Karaca',
      outlet: 'Tribün TV',
      questionTr: `${opponentName} karşısında nasıl bir oyun planı izleyeceksiniz?`,
      options: [
        {
          tone: 'POZİTİF',
          textTr: 'Önde baskı yapan, taraftarı ayağa kaldıran cesur bir futbol oynayacağız.',
          boardDelta: 2,
          fanDelta: 4,
          moraleDelta: 2,
          headlineSnippetTr: 'CESUR FUTBOL SÖZÜ!',
        },
        {
          tone: 'TEMKİNLİ',
          textTr: 'Rakibe saygı duyuyoruz ama disiplinli kalarak 3 puanı hedefliyoruz.',
          boardDelta: 3,
          fanDelta: 1,
          moraleDelta: 2,
          headlineSnippetTr: 'DİSİPLİNLE 3 PUAN HEDEFİ',
        },
        {
          tone: 'SERT',
          textTr: 'Rakibin ne yaptığı bizi ilgilendirmiyor, sahaya çıkıp kazanacağız.',
          boardDelta: 1,
          fanDelta: 4,
          moraleDelta: 1,
          headlineSnippetTr: 'RAKİBE AÇIK MEYDAN OKUMA!',
        },
      ],
    },
  ];

  const questions =
    dynamicQuestions && dynamicQuestions.length > 0
      ? dynamicQuestions
      : fallbackQuestions;
  const currentQ = questions[questionIdx];

  const handleAnswer = (opt: DynamicPressQuestion['options'][number]) => {
    triggerCameraFlash();
    const gestureBonus = gesture === 'SMILE' ? 1 : 0;
    const nextMorale = totalMorale + opt.moraleDelta + gestureBonus;
    setTotalMorale(nextMorale);
    setBoardTrust((v) => Math.max(15, Math.min(99, v + opt.boardDelta)));
    setFanTrust((v) => Math.max(15, Math.min(99, v + opt.fanDelta)));

    if (questionIdx + 1 < questions.length) {
      setQuestionIdx((prev) => prev + 1);
    } else {
      setFinalHeadline(opt.headlineSnippetTr);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Animated Camera Flash Burst Overlay */}
          <Animated.View
            pointerEvents="none"
            style={[styles.flashOverlay, { opacity: flashOpacity }]}
          />

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Top Bar + Live Board / Fan Trust Meters */}
            <View style={styles.topBar}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>BASIN TOPLANTISI SALONU</Text>
                <Text style={styles.title}>{clubName} • Medya Oturumu</Text>
              </View>
              <View style={styles.trustRow}>
                <View style={styles.trustPill}>
                  <Text style={styles.trustLabel}>YÖNETİM</Text>
                  <Text style={[styles.trustVal, TABULAR_NUMS]}>%{boardTrust}</Text>
                </View>
                <View style={styles.trustPill}>
                  <Text style={styles.trustLabel}>TARAFTAR</Text>
                  <Text style={[styles.trustVal, TABULAR_NUMS, { color: TOKENS.colors.gold }]}>
                    %{fanTrust}
                  </Text>
                </View>
              </View>
            </View>

            {finalHeadline ? (
              /* Ertesi Gün REWRITE SPOR Gazete Manşeti */
              <View style={styles.paperReveal}>
                <View style={styles.paperMasthead}>
                  <Text style={styles.paperBrand}>REWRITE SPOR</Text>
                  <Text style={styles.paperTag}>ERTESİ GÜN MANŞETİ</Text>
                </View>
                <Text style={styles.paperHeadline}>{finalHeadline}</Text>
                <Text style={styles.paperBody}>
                  {clubName} teknik direktörünün açıklamaları spor gündemine damga vurdu. Yönetim güveni %{boardTrust}, taraftar desteği %{fanTrust} seviyesinde!
                </Text>
                <Pressable
                  style={styles.finishBtn}
                  onPress={() => {
                    const hl = finalHeadline;
                    const delta = totalMorale;
                    setFinalHeadline(null);
                    setQuestionIdx(0);
                    setTotalMorale(0);
                    onComplete(
                      delta,
                      `Basın toplantısı tamamlandı (Moral ${delta >= 0 ? `+${delta}` : delta}%).`,
                      hl,
                    );
                    onClose();
                  }}
                >
                  <Text style={styles.finishText}>BASIN ODASINDAN AYRIL →</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Question Card */}
                {currentQ && (
                  <View style={styles.questionBox}>
                    <Text style={styles.qMeta}>
                      📷 SORU {questionIdx + 1}/{questions.length} • {currentQ.reporter} ({currentQ.outlet})
                    </Text>
                    <Text style={styles.qText}>“{currentQ.questionTr}”</Text>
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
                      onPress={() => handleAnswer(opt)}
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
                      <Text style={styles.optionText}>{opt.textTr}</Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable style={styles.closeBtn} onPress={onClose}>
                  <Text style={styles.closeText}>Yardımcıya Bırak (Toplantıdan Ayrıl)</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,8,15,0.88)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: TOKENS.colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 18,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    zIndex: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  trustRow: {
    flexDirection: 'row',
    gap: 6,
  },
  trustPill: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
  },
  trustLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 8.5,
    fontWeight: '800',
  },
  trustVal: {
    color: TOKENS.colors.emerald,
    fontSize: 12.5,
    fontWeight: '900',
  },
  questionBox: {
    backgroundColor: 'rgba(99,102,241,0.16)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(129,140,248,0.38)',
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
  paperReveal: {
    backgroundColor: '#F3EAD8',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#C8B896',
    gap: 10,
  },
  paperMasthead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#1E242B',
    paddingBottom: 6,
  },
  paperBrand: {
    color: '#991B1B',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  paperTag: {
    color: '#374151',
    fontSize: 10,
    fontWeight: '900',
  },
  paperHeadline: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  paperBody: {
    color: '#374151',
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  finishBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  finishText: {
    color: '#F4F6FA',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});
