import React from 'react';
import { Image } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import type { EuropeanCompetitionTier } from '@rewrite-fc/engine';
import { ORGANIZATION_LOGOS } from '../assets/visualPack';

export interface CompetitionEmblemProps {
  tier: EuropeanCompetitionTier | 'LEAGUE';
  size?: number;
}

const TIER_TO_ORG_SLUG: Readonly<Record<EuropeanCompetitionTier | 'LEAGUE', string>> = {
  CHAMPIONS: 'uefa-sampiyonlar-ligi',
  EUROPE: 'uefa-avrupa-ligi',
  CONFERENCE: 'uefa-konferans-ligi',
  LEAGUE: 'super-lig',
};

const EMBLEM_PALETTE: Readonly<
  Record<EuropeanCompetitionTier | 'LEAGUE', { bg: string; accent: string }>
> = {
  CHAMPIONS: { bg: '#0F1C3F', accent: '#E2E8F0' },
  EUROPE: { bg: '#1F1A14', accent: '#F2B86A' },
  CONFERENCE: { bg: '#0F2A1F', accent: '#67D5A1' },
  LEAGUE: { bg: '#2B1117', accent: '#F8FAFC' },
};

/**
 * Original, color-based minimalist competition emblems (from visual pack with SVG fallback).
 */
export function CompetitionEmblem({
  tier,
  size = 36,
}: CompetitionEmblemProps): React.JSX.Element {
  const slug = TIER_TO_ORG_SLUG[tier];
  const logo = ORGANIZATION_LOGOS[slug];
  if (logo) {
    return (
      <Image
        source={logo}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }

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
