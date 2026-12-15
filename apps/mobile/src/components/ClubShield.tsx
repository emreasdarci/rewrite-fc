import React, { useId } from 'react';
import Svg, { ClipPath, Defs, Path, Polygon, Rect } from 'react-native-svg';
import type { BadgePattern } from '@rewrite-fc/engine';

export interface ClubShieldProps {
  primaryColor: string;
  secondaryColor: string;
  pattern: BadgePattern;
  size?: number;
  borderColor?: string;
}

const SHIELD_PATH =
  'M 50 4 L 88 18 V 52 C 88 76 69 92 50 100 C 31 92 12 76 12 52 V 18 Z';

/**
 * Minimalist geometric color-only club shield (no trademarked logos).
 * Supports all 5 Rewrite FC patterns: solid, stripes, halves, hoops, sash.
 */
export function ClubShield({
  primaryColor,
  secondaryColor,
  pattern,
  size = 40,
  borderColor = '#E6EEF8',
}: ClubShieldProps): React.JSX.Element {
  const uniqueId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `shield-clip-${uniqueId}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 104">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={SHIELD_PATH} />
        </ClipPath>
      </Defs>

      {/* Base primary fill */}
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
          <Rect x={16} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={43} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={70} y={0} width={14} height={104} fill={secondaryColor} clipPath={`url(#${clipId})`} />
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
          <Rect x={0} y={52} width={100} height={16} fill={secondaryColor} clipPath={`url(#${clipId})`} />
          <Rect x={0} y={84} width={100} height={16} fill={secondaryColor} clipPath={`url(#${clipId})`} />
        </>
      )}

      {pattern === 'sash' && (
        <Polygon
          points="0,20 20,0 100,84 80,104"
          fill={secondaryColor}
          clipPath={`url(#${clipId})`}
        />
      )}

      {/* Minimalist shield outline */}
      <Path
        d={SHIELD_PATH}
        fill="none"
        stroke={borderColor}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
