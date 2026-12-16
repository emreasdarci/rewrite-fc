import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export interface StadiumBackdropProps {
  primaryColor: string;
  secondaryColor: string;
  height?: number;
}

/**
 * 2026 Broadcast Night Stadium Floodlight & Club Ambient Glow Backdrop.
 * Pure original vector atmosphere (zero copyrighted assets).
 */
export function StadiumBackdrop({
  primaryColor,
  secondaryColor,
  height = 190,
}: StadiumBackdropProps): React.JSX.Element {
  return (
    <View style={[styles.wrap, { height }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 380 190" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="nightSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#070B12" stopOpacity="1" />
            <Stop offset="65%" stopColor="#0F1826" stopOpacity="1" />
            <Stop offset="100%" stopColor="#080D14" stopOpacity="1" />
          </LinearGradient>
          <RadialGradient id="leftFlood" cx="18%" cy="12%" r="55%">
            <Stop offset="0%" stopColor={primaryColor} stopOpacity="0.46" />
            <Stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="rightFlood" cx="84%" cy="16%" r="52%">
            <Stop offset="0%" stopColor={secondaryColor} stopOpacity="0.34" />
            <Stop offset="100%" stopColor={secondaryColor} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="pitchGlow" x1="0%" y1="100%" x2="0%" y2="0%">
            <Stop offset="0%" stopColor="#10B981" stopOpacity="0.18" />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        <Rect x={0} y={0} width={380} height={190} fill="url(#nightSky)" />
        <Rect x={0} y={0} width={380} height={190} fill="url(#leftFlood)" />
        <Rect x={0} y={0} width={380} height={190} fill="url(#rightFlood)" />

        {/* Subtle floodlight beams */}
        <Path d="M 30 0 L 145 190 L 90 190 Z" fill="#FFFFFF" fillOpacity={0.04} />
        <Path d="M 350 0 L 235 190 L 290 190 Z" fill="#FFFFFF" fillOpacity={0.04} />

        {/* Stylized stadium bowl silhouette */}
        <Path
          d="M 0 132 Q 190 96 380 132 L 380 190 L 0 190 Z"
          fill="#0B131F"
          fillOpacity={0.78}
        />
        <Path
          d="M 0 144 Q 190 112 380 144"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1.2}
          fill="none"
        />
        <Rect x={0} y={135} width={380} height={55} fill="url(#pitchGlow)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});
