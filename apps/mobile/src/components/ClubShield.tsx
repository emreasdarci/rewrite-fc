import React, { useId } from 'react';
import { Image } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import type { BadgePattern } from '@rewrite-fc/engine';
import { getClubAssets } from '../assets/visualPack';

export interface ClubShieldProps {
  sourceKey?: string;
  primaryColor: string;
  secondaryColor: string;
  pattern: BadgePattern;
  size?: number;
  borderColor?: string;
}

const OUTER_SHIELD_PATH =
  'M 50 4 L 89 17 V 50 C 89 75 70 92 50 100 C 30 92 11 75 11 50 V 17 Z';

const INNER_BEVEL_PATH =
  'M 50 9 L 84 20.5 V 50 C 84 71.5 67.5 86.5 50 94 C 32.5 86.5 16 71.5 16 50 V 20.5 Z';

/**
 * Broadcast-grade geometric color-only club shield (no trademarked logos).
 * Supports solid, stripes, halves, hoops, and sash with subtle inner bevel & sheen.
 */
export function ClubShield({
  sourceKey,
  primaryColor,
  secondaryColor,
  pattern,
  size = 40,
  borderColor = 'rgba(248,250,252,0.88)',
}: ClubShieldProps): React.JSX.Element {
  const uniqueId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `shield-clip-${uniqueId}`;
  const sheenId = `shield-sheen-${uniqueId}`;

  const packAssets = getClubAssets(sourceKey);
  if (packAssets) {
    return (
      <Image
        source={packAssets.logo}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 100 104">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={OUTER_SHIELD_PATH} />
        </ClipPath>
        <LinearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
          <Stop offset="48%" stopColor="#FFFFFF" stopOpacity={0.04} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={0.26} />
        </LinearGradient>
      </Defs>

      {/* Primary base */}
      <Rect
        x={0}
        y={0}
        width={100}
        height={104}
        fill={primaryColor}
        clipPath={`url(#${clipId})`}
      />

      {/* Pattern overlays */}
      {pattern === 'stripes' && (
        <>
          <Rect x={15} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={43} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={71} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
        </>
      )}

      {pattern === 'halves' && (
        <Rect
          x={50}
          y={0}
          width={50}
          height={104}
          fill={secondaryColor}
          clipPath={`url(#${clipId})`}
        />
      )}

      {pattern === 'hoops' && (
        <>
          <Rect x={0} y={20} width={100} height={16} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={0} y={50} width={100} height={16} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={0} y={80} width={100} height={16} fill={secondaryColor} clipPath={`url(#${clipId})`} />
        </>
      )}

      {pattern === 'sash' && (
        <Polygon
          points="0,20 20,0 100,84 80,104"
          fill={secondaryColor}
          clipPath={`url(#${clipId})`}
        />
      )}

      {/* Broadcast sheen gradient */}
      <Rect
        x={0}
        y={0}
        width={100}
        height={104}
        fill={`url(#${sheenId})`}
        clipPath={`url(#${clipId})`}
      />

      {/* Subtle inner bevel */}
      <Path
        d={INNER_BEVEL_PATH}
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={1.6}
      />

      {/* Crisp outer broadcast stroke */}
      <Path
        d={OUTER_SHIELD_PATH}
        fill="none"
        stroke={borderColor}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
