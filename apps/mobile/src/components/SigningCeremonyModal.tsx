import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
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
          {/* Dual-Color Split Stadium Tunnel Banner (inspired by transfer cinematics) */}
          <View style={styles.cinematicBanner}>
            <Svg width="100%" height={138} viewBox="0 0 320 138">
              <Defs>
                <LinearGradient id="leftGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor={clubVisuals.primaryColor} stopOpacity="0.65" />
                  <Stop offset="50%" stopColor="#080D14" stopOpacity="0.95" />
                  <Stop offset="100%" stopColor={clubVisuals.secondaryColor} stopOpacity="0.65" />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={320} height={138} rx={14} fill="url(#leftGlow)" />
              {/* Subtle chevron light streaks */}
              <Path d="M 18 28 L 46 69 L 18 110" stroke="rgba(255,255,255,0.16)" strokeWidth={4} fill="none" />
              <Path d="M 38 28 L 66 69 L 38 110" stroke="rgba(255,255,255,0.10)" strokeWidth={3} fill="none" />
              <Path d="M 302 28 L 274 69 L 302 110" stroke="rgba(255,255,255,0.16)" strokeWidth={4} fill="none" />
              <Path d="M 282 28 L 254 69 L 282 110" stroke="rgba(255,255,255,0.10)" strokeWidth={3} fill="none" />
              {/* Center Jersey Silhouette with Selected Number */}
              <Path
                d="M 134 44 L 146 38 L 174 38 L 186 44 L 198 62 L 184 72 L 178 62 L 178 122 L 142 122 L 142 62 L 136 72 L 122 62 Z"
                fill={clubVisuals.primaryColor}
                stroke={signed ? TOKENS.colors.gold : 'rgba(255,255,255,0.55)'}
                strokeWidth={2}
              />
              <Circle cx={160} cy={22} r={11} fill="#D8B392" />
              <SvgText
                x={160}
                y={92}
                fill="#FFFFFF"
                fontSize={24}
                fontWeight="900"
                textAnchor="middle"
              >
                {selectedNumber}
              </SvgText>
            </Svg>

            <View style={styles.bannerShieldLeft}>
              <ClubShield
                sourceKey={clubSourceKey}
                primaryColor={clubVisuals.primaryColor}
                secondaryColor={clubVisuals.secondaryColor}
                pattern={clubVisuals.pattern}
                size={38}
              />
            </View>
            <View style={styles.bannerBadgeRight}>
              <Text style={styles.bannerBadgeText}>
                {signed ? 'RESMİ' : 'İMZA'}
              </Text>
            </View>
          </View>

          <View style={styles.stageBox}>
            <Text style={styles.eyebrow}>
              {signed ? 'RESMEN AÇIKLANDI!' : `${clubName.toUpperCase()} • RESMİ İMZA TÖRENİ`}
            </Text>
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
    backgroundColor: 'rgba(4,8,15,0.9)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
  },
  cinematicBanner: {
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  bannerShieldLeft: {
    position: 'absolute',
    left: 12,
    top: 12,
  },
  bannerBadgeRight: {
    position: 'absolute',
    right: 12,
    top: 12,
    backgroundColor: 'rgba(8,13,20,0.8)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.gold,
  },
  bannerBadgeText: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  stageBox: {
    alignItems: 'center',
    marginBottom: 12,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 4,
  },
  playerSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  contractRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  contractCell: {
    flex: 1,
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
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
    marginTop: 3,
  },
  pickLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  numRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  numChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numChipActive: {
    backgroundColor: TOKENS.colors.goldBg,
    borderColor: TOKENS.colors.gold,
  },
  numText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 14,
    fontWeight: '900',
  },
  numTextActive: {
    color: TOKENS.colors.gold,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.cardElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  signBtn: {
    flex: 2,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  signText: {
    color: TOKENS.colors.bg,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  doneBox: {
    gap: 12,
  },
  doneBanner: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 19,
  },
});
