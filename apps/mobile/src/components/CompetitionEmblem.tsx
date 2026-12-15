import React from 'react';
import Svg, { Circle, Polygon } from 'react-native-svg';
import type { EuropeanCompetitionTier } from '@rewrite-fc/engine';

export interface CompetitionEmblemProps {
  tier: EuropeanCompetitionTier | 'LEAGUE';
  size?: number;
}

const EMBLEM_PALETTE: Readonly<
  Record<EuropeanCompetitionTier | 'LEAGUE', { bg: string; accent: string }>
> = {
  CHAMPIONS: { bg: '#0F1C3F', accent: '#E2E8F0' },
  EUROPE: { bg: '#1F1A14', accent: '#F2B86A' },
  CONFERENCE: { bg: '#0F2A1F', accent: '#67D5A1' },
  LEAGUE: { bg: '#2B1117', accent: '#F8FAFC' },
};

/**
 * Original, inspired-by minimalist geometric vector emblems for competitions.
 * Never includes trademarked UEFA/TFF/FIFA logos.
 */
export function CompetitionEmblem({
  tier,
  size = 36,
}: CompetitionEmblemProps): React.JSX.Element {
  const palette = EMBLEM_PALETTE[tier];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={28} fill={palette.bg} stroke={palette.accent} strokeWidth={3} />
      <Polygon
        points="32,12 37,25 51,25 40,34 44,48 32,40 20,48 24,34 13,25 27,25"
        fill={palette.accent}
      />
    </Svg>
  );
}
