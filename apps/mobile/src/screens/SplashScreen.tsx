import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { APP_LOGO } from '../assets/visualPack';
import { TOKENS } from '../theme/tokens';

export interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps): React.JSX.Element {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.72)).current;
  const ringScale = useRef(new Animated.Value(0.85)).current;
  const ringOpacity = useRef(new Animated.Value(0.15)).current;
  const sweepX = useRef(new Animated.Value(-280)).current;
  const textY = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 620,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 48,
          useNativeDriver: true,
        }),
        Animated.timing(ringScale, {
          toValue: 1.14,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0.75,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(sweepX, {
          toValue: 280,
          duration: 1350,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 600,
          delay: 320,
          useNativeDriver: true,
        }),
        Animated.timing(textY, {
          toValue: 0,
          duration: 600,
          delay: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(550),
      Animated.timing(exitOpacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  }, [
    exitOpacity,
    logoOpacity,
    logoScale,
    onFinish,
    ringOpacity,
    ringScale,
    sweepX,
    textOpacity,
    textY,
  ]);

  return (
    <Animated.View style={[styles.root, { opacity: exitOpacity }]}>
      {/* Stadium floodlight sweep beam */}
      <Animated.View
        style={[
          styles.floodlightBeam,
          { transform: [{ translateX: sweepX }, { rotate: '18deg' }] },
        ]}
      />

      <View style={styles.centerBox}>
        {/* Pulsing emerald/gold glow halo behind logo */}
        <Animated.View
          style={[
            styles.glowHalo,
            { opacity: ringOpacity, transform: [{ scale: ringScale }] },
          ]}
        />

        {/* Animated Rewrite FC Official Logo */}
        <Animated.View
          style={[
            styles.logoFrame,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Image source={APP_LOGO} style={styles.logoImage} resizeMode="cover" />
        </Animated.View>

        <Animated.View
          style={[
            styles.textBox,
            { opacity: textOpacity, transform: [{ translateY: textY }] },
          ]}
        >
          <Text style={styles.wordmark}>REWRITE FC</Text>
          <Text style={styles.tagline}>FUTBOL TARİHİNİ YENİDEN YAZ</Text>
        </Animated.View>
      </View>
    </Animated.View>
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
    width: 150,
    height: '170%',
    backgroundColor: 'rgba(16, 185, 129, 0.10)',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  glowHalo: {
    position: 'absolute',
    top: -12,
    width: 224,
    height: 224,
    borderRadius: 56,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  logoFrame: {
    width: 200,
    height: 200,
    borderRadius: 42,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(245, 158, 11, 0.7)',
    backgroundColor: TOKENS.colors.card,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  textBox: {
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    color: TOKENS.colors.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 3.4,
  },
  tagline: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
