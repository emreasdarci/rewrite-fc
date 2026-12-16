import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Line, Polygon, Rect } from 'react-native-svg';
import { TOKENS } from '../theme/tokens';

export type CinematicKind = 'TUNNEL' | 'GOAL' | 'SIGNING';

export interface CinematicOverlayProps {
  visible: boolean;
  kind: CinematicKind;
  title: string;
  subtitle: string;
  accentColor?: string;
  reduceMotion?: boolean;
  onDismiss: () => void;
}

/**
 * Lightweight, skippable layered SVG/Animated cinematic card (zero heavy video files).
 * Respects Reduce Motion accessibility preference.
 */
export function CinematicOverlay({
  visible,
  kind,
  title,
  subtitle,
  accentColor = TOKENS.colors.emerald,
  reduceMotion = false,
  onDismiss,
}: CinematicOverlayProps): React.JSX.Element {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.92)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      return;
    }
    opacity.setValue(0);
    scale.setValue(0.92);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, reduceMotion, scale, visible]);

  if (!visible) {
    return <Modal visible={false} transparent />;
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            { borderColor: accentColor, opacity, transform: [{ scale }] },
          ]}
        >
          {/* Procedural atmospheric SVG backdrop */}
          <View style={styles.artWrap}>
            <Svg width="100%" height={128} viewBox="0 0 320 128">
              <Rect x={0} y={0} width={320} height={128} rx={12} fill={TOKENS.colors.bg} />
              {/* Perspective tunnel / stadium floodlight lines */}
              <Polygon
                points="0,0 110,40 110,88 0,128"
                fill="rgba(244,246,250,0.04)"
              />
              <Polygon
                points="320,0 210,40 210,88 320,128"
                fill="rgba(244,246,250,0.04)"
              />
              <Rect
                x={110}
                y={36}
                width={100}
                height={56}
                rx={6}
                fill={accentColor}
                fillOpacity={0.18}
                stroke={accentColor}
                strokeWidth={1.5}
              />
              <Line
                x1={0}
                y1={116}
                x2={320}
                y2={116}
                stroke={accentColor}
                strokeOpacity={0.45}
                strokeWidth={2}
              />
            </Svg>
          </View>

          <Text style={[styles.eyebrow, { color: accentColor }]}>
            {kind === 'TUNNEL'
              ? 'STADYUM TÜNELİ'
              : kind === 'GOAL'
                ? 'GOOOOOL!'
                : 'RESMİ İMZA DUYURUSU'}
          </Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          <Pressable style={styles.skipBtn} onPress={onDismiss}>
            <Text style={styles.skipText}>DEVAM ET / ATLA</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,13,20,0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: TOKENS.colors.card,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    gap: 10,
  },
  artWrap: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    marginTop: 4,
  },
  title: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  subtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  skipBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  skipText: {
    color: '#081408',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
});
