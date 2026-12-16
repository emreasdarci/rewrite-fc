import type { TextStyle } from 'react-native';

export type HistoricalVisualEra = 'retro' | 'transition' | 'modern';

/**
 * Minimal Cinematic Turkish Football Management Design System (v3.0)
 * Palette: Deep Navy/Anthracite (#080D14, #111923, #192431),
 * Controlled Pitch Green (#B8F34A), Championship Gold (#D4AF37), Light Text (#F4F6FA).
 */
export const TOKENS = {
  colors: {
    bg: '#080D14',
    bgSoft: '#0D1522',
    card: '#111923',
    cardElevated: '#192431',
    border: 'rgba(244,246,250,0.08)',
    borderStrong: 'rgba(244,246,250,0.16)',
    emerald: '#B8F34A',
    emeraldSoft: '#B8F34A',
    emeraldBg: 'rgba(184,243,74,0.13)',
    gold: '#D4AF37',
    goldBg: 'rgba(212,175,55,0.15)',
    amber: '#D4AF37',
    amberSoft: '#E6C96E',
    amberBg: 'rgba(212,175,55,0.14)',
    danger: '#EF4444',
    dangerBg: 'rgba(239,68,68,0.15)',
    sky: '#5CC8FF',
    skyBg: 'rgba(92,200,255,0.14)',
    rose: '#FB7185',
    roseBg: 'rgba(251,113,133,0.15)',
    textPrimary: '#F4F6FA',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    pitchDark: '#123F2B',
    pitchLight: '#174E35',
    pitchLine: 'rgba(244,246,250,0.55)',
  },
  spacing: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
  },
  radius: {
    sm: 10,
    md: 12,
    card: 16,
    pill: 999,
  },
  touchTargetMin: 44,
} as const;

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

/**
 * Maps a seasonKey to a purely visual presentation era:
 * - 1992-2005: 'retro' (gazete/klasik skor şeridi)
 * - 2006-2015: 'transition' (geçiş dönemi yayın grafiği)
 * - 2016+:     'modern' (modern minimal broadcast)
 * Rules and VAR ALWAYS come strictly from `@rewrite-fc/engine` `getSeasonRule()`.
 */
export function getHistoricalVisualEra(seasonKey: string): HistoricalVisualEra {
  const startYear = Number(seasonKey.slice(0, 4));
  if (startYear <= 2005) return 'retro';
  if (startYear <= 2015) return 'transition';
  return 'modern';
}

export function getEraLabelTr(era: HistoricalVisualEra): string {
  switch (era) {
    case 'retro':
      return 'RETRO YAYIN';
    case 'transition':
      return 'KLASİK YAYIN';
    case 'modern':
      return 'MODERN YAYIN';
  }
}

/**
 * Ensures dynamic club accent colors maintain legible contrast on dark surfaces.
 */
export function getReadableClubAccent(
  primaryHex: string,
  secondaryHex: string,
): string {
  const parseLuminance = (hex: string): number => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return parseLuminance(primaryHex) >= 0.24 ? primaryHex : secondaryHex;
}
