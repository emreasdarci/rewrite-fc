import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { TOKENS } from '../theme/tokens';

export interface LockerRoomModalProps {
  visible: boolean;
  clubName: string;
  contextLabel: string;
  onDeliverTalk: (moraleDelta: number, message: string) => void;
  onClose: () => void;
}

const SPEECHES = [
  {
    id: 'fire',
    tag: 'ATEŞLEYİCİ MOTİVASYON',
    color: TOKENS.colors.emerald,
    speech: 'Bu forma için son düdüğe kadar savaşın! Tribünler arkanızda, çıkıp maçı alın.',
    effect: '+4 Moral • +2 Pres İştahı',
    delta: 4,
  },
  {
    id: 'tactical',
    tag: 'TAKTİK DİSİPLİN',
    color: TOKENS.colors.sky,
    speech: 'Planımıza sadık kalın. Bloklar arası mesafeyi koruyun, acele etmeden boşlukları bulun.',
    effect: '+2 Moral • +3 Pas İsabeti',
    delta: 2,
  },
  {
    id: 'calm',
    tag: 'SAKİN & KONTROLLÜ',
    color: TOKENS.colors.gold,
    speech: 'Üzerinizde baskı yok. Kendi oyununuzu oynayın ve keyif alın, kalite bizde.',
    effect: '+3 Moral • Düşük Kart Riski',
    delta: 3,
  },
  {
    id: 'strict',
    tag: 'SERT UYARI',
    color: TOKENS.colors.danger,
    speech: 'Basit hatalara tahammülüm yok! İlk dakikadan itibaren konsantre olmak zorundasınız.',
    effect: '+1 Odak • Yüksek Gerilim',
    delta: 1,
  },
] as const;

export function LockerRoomModal({
  visible,
  clubName,
  contextLabel,
  onDeliverTalk,
  onClose,
}: LockerRoomModalProps): React.JSX.Element {
  const [delivered, setDelivered] = useState<string | null>(null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Stylized Tactical Whiteboard Illustration */}
          <View style={styles.boardRow}>
            <View style={styles.boardSvgWrap}>
              <Svg width={74} height={54} viewBox="0 0 74 54">
                <Rect x={2} y={2} width={70} height={50} rx={6} fill="#142334" stroke={TOKENS.colors.gold} strokeWidth={1.5} />
                <Line x1={37} y1={4} x2={37} y2={50} stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
                <Circle cx={37} cy={27} r={7} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
                <Circle cx={18} cy={18} r={3} fill={TOKENS.colors.emerald} />
                <Circle cx={18} cy={36} r={3} fill={TOKENS.colors.emerald} />
                <Circle cx={30} cy={27} r={3} fill={TOKENS.colors.emerald} />
                <Circle cx={52} cy={20} r={3} fill={TOKENS.colors.danger} />
                <Circle cx={52} cy={34} r={3} fill={TOKENS.colors.danger} />
                <Line x1={21} y1={18} x2={44} y2={14} stroke={TOKENS.colors.gold} strokeWidth={1.3} strokeDasharray="3,2" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>SOYUNMA ODASI KONUŞMASI</Text>
              <Text style={styles.title}>{clubName}</Text>
              <Text style={styles.sub}>{contextLabel}</Text>
            </View>
          </View>

          {delivered ? (
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>Takım Tepkisi: Motive Oldu!</Text>
              <Text style={styles.resultBody}>{delivered}</Text>
              <Pressable
                style={styles.doneBtn}
                onPress={() => {
                  setDelivered(null);
                  onClose();
                }}
              >
                <Text style={styles.doneText}>SAHAYA ÇIK</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.list}>
              {SPEECHES.map((s) => (
                <Pressable
                  key={s.id}
                  style={styles.speechCard}
                  onPress={() => {
                    const msg = `${s.tag}: ${s.effect}`;
                    setDelivered(msg);
                    onDeliverTalk(s.delta, msg);
                  }}
                >
                  <View style={styles.speechHead}>
                    <Text style={[styles.speechTag, { color: s.color }]}>{s.tag}</Text>
                    <Text style={styles.speechEffect}>{s.effect}</Text>
                  </View>
                  <Text style={styles.speechText}>“{s.speech}”</Text>
                </Pressable>
              ))}

              <Pressable style={styles.skipBtn} onPress={onClose}>
                <Text style={styles.skipText}>Konuşma Yapmadan Geç</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,8,15,0.88)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  boardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  boardSvgWrap: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 2,
  },
  sub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  list: {
    gap: 8,
  },
  speechCard: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  speechHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  speechTag: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  speechEffect: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  speechText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  skipBtn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  skipText: {
    color: TOKENS.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  resultBox: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.35)',
    gap: 10,
  },
  resultTitle: {
    color: TOKENS.colors.emerald,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  resultBody: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    textAlign: 'center',
  },
  doneBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    color: TOKENS.colors.bg,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
