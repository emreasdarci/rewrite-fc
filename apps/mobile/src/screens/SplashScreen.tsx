import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { CompetitionEmblem } from '../components/CompetitionEmblem';
import { TOKENS } from '../theme/tokens';

export interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps): React.JSX.Element {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.86)).current;
  const sweepX = useRef(new Animated.Value(-260)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(sweepX, {
        toValue: 260,
        duration: 1400,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(onFinish, 1650);
    return () => clearTimeout(timer);
  }, [fade, onFinish, scale, sweepX]);

  return (
    <View style={styles.root}>
      {/* Subtle stadium floodlight sweep */}
      <Animated.View
        style={[
          styles.floodlightBeam,
          { transform: [{ translateX: sweepX }, { rotate: '18deg' }] },
        ]}
      />

      <Animated.View
        style={[
          styles.centerBox,
          { opacity: fade, transform: [{ scale }] },
        ]}
      >
        <View style={styles.glowRing}>
          <CompetitionEmblem tier="LEAGUE" size={76} />
        </View>
        <Text style={styles.wordmark}>REWRITE FC</Text>
        <Text style={styles.tagline}>TARİHİ YENİDEN YAZ</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  floodlightBeam: {
    position: 'absolute',
    width: 140,
    height: '160%',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  centerBox: {
    alignItems: 'center',
    gap: 14,
  },
  glowRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 2,
    borderColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: TOKENS.colors.textPrimary,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 3.2,
  },
  tagline: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
});
