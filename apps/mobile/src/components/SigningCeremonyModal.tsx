import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ClubVisuals } from '@rewrite-fc/engine';
import { ClubShield } from './ClubShield';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface SigningCandidate {
  id: string;
  playerName: string;
  position: string;
  overall: number;
  nationality: string;
  feeText: string;
  wageText: string;
}

export interface SigningCeremonyModalProps {
  candidate: SigningCandidate | null;
  clubName: string;
  clubSourceKey: string;
  clubVisuals: ClubVisuals;
  onConfirmSign: (jerseyNumber: number) => void;
  onClose: () => void;
}

const JERSEY_NUMBERS = [7, 8, 9, 10, 11, 14, 20, 23] as const;

export function SigningCeremonyModal({
  candidate,
  clubName,
  clubSourceKey,
  clubVisuals,
  onConfirmSign,
  onClose,
}: SigningCeremonyModalProps): React.JSX.Element {
  const [selectedNumber, setSelectedNumber] = useState<number>(10);
  const [signed, setSigned] = useState<boolean>(false);

  if (!candidate) {
    return <Modal visible={false} transparent />;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <ClubShield
              sourceKey={clubSourceKey}
              primaryColor={clubVisuals.primaryColor}
              secondaryColor={clubVisuals.secondaryColor}
              pattern={clubVisuals.pattern}
              size={44}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {signed ? 'RESMEN AÇIKLANDI!' : 'RESMİ İMZA TÖRENİ'}
              </Text>
              <Text style={styles.clubTitle}>{clubName}</Text>
            </View>
          </View>

          {/* Stylized Player Portrait in New Club Kit */}
          <View style={styles.stageBox}>
            <Svg width={92} height={92} viewBox="0 0 92 92">
              <Circle
                cx={46}
                cy={46}
                r={44}
                fill={TOKENS.colors.cardElevated}
                stroke={signed ? TOKENS.colors.gold : TOKENS.colors.emerald}
                strokeWidth={2.5}
              />
              <Path
                d="M 16 84 C 19 63 32 57 46 57 C 60 57 73 63 76 84 Z"
                fill={clubVisuals.primaryColor}
              />
              <Path
                d="M 38 58 L 46 68 L 54 58 Z"
                fill={clubVisuals.secondaryColor}
              />
              <Circle cx={46} cy={35} r={16} fill="#D8B392" />
            </Svg>

            <Text style={styles.playerName}>{candidate.playerName}</Text>
            <Text style={styles.playerSub}>
              {candidate.position} • OVR {candidate.overall} • {candidate.nationality}
            </Text>
          </View>

          {/* Contract Terms */}
          <View style={styles.contractRow}>
            <View style={styles.contractCell}>
              <Text style={styles.cellLabel}>BONSERVİS</Text>
              <Text style={[styles.cellVal, TABULAR_NUMS]}>{candidate.feeText}</Text>
            </View>
            <View style={styles.contractCell}>
              <Text style={styles.cellLabel}>MAAŞ</Text>
              <Text style={[styles.cellVal, TABULAR_NUMS]}>{candidate.wageText}</Text>
            </View>
            <View style={styles.contractCell}>
              <Text style={styles.cellLabel}>FORMA NO</Text>
              <Text style={[styles.cellVal, TABULAR_NUMS, { color: TOKENS.colors.gold }]}>
                #{selectedNumber}
              </Text>
            </View>
          </View>

          {!signed ? (
            <>
              <Text style={styles.pickLabel}>FORMA NUMARASI SEÇ</Text>
              <View style={styles.numRow}>
                {JERSEY_NUMBERS.map((num) => {
                  const active = selectedNumber === num;
                  return (
                    <Pressable
                      key={num}
                      style={[styles.numChip, active && styles.numChipActive]}
                      onPress={() => setSelectedNumber(num)}
                    >
                      <Text
                        style={[
                          styles.numText,
                          TABULAR_NUMS,
                          active && styles.numTextActive,
                        ]}
                      >
                        {num}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.actions}>
                <Pressable style={styles.cancelBtn} onPress={onClose}>
                  <Text style={styles.cancelText}>SONRA</Text>
                </Pressable>
                <Pressable
                  style={styles.signBtn}
                  onPress={() => {
                    setSigned(true);
                    onConfirmSign(selectedNumber);
                  }}
                >
                  <Text style={styles.signText}>SÖZLEŞMEYİ İMZALA</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.doneBox}>
              <Text style={styles.doneBanner}>
                Hoş Geldin {candidate.playerName}! #{selectedNumber} numaralı forma ile kadroya katıldı.
              </Text>
              <Pressable
                style={styles.signBtn}
                onPress={() => {
                  setSigned(false);
                  onClose();
                }}
              >
                <Text style={styles.signText}>TRANSFER MERKEZİNE DÖN</Text>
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
    backgroundColor: 'rgba(8,13,20,0.88)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.gold,
    padding: 18,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  clubTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 17,
    fontWeight: '900',
  },
  stageBox: {
    alignItems: 'center',
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    paddingVertical: 14,
    gap: 6,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  playerSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  contractRow: {
    flexDirection: 'row',
    gap: 8,
  },
  contractCell: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 10,
    alignItems: 'center',
  },
  cellLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
  },
  cellVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 2,
  },
  pickLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  numRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  numChip: {
    width: 44,
    height: 40,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.bg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numChipActive: {
    backgroundColor: TOKENS.colors.amberBg,
    borderColor: TOKENS.colors.gold,
  },
  numText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  numTextActive: {
    color: TOKENS.colors.gold,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 0.7,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  signBtn: {
    flex: 1.5,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signText: {
    color: '#081408',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  doneBox: {
    gap: 12,
  },
  doneBanner: {
    color: TOKENS.colors.emerald,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 19,
  },
});
