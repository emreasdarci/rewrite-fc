import type { TextStyle } from 'react-native';

export const TOKENS = {
  colors: {
    bg: '#0B1120',
    card: '#131C2E',
    cardElevated: '#1A263D',
    border: 'rgba(255,255,255,0.08)',
    borderStrong: 'rgba(255,255,255,0.14)',
    emerald: '#10B981',
    emeraldSoft: '#67D5A1',
    emeraldBg: 'rgba(16,185,129,0.14)',
    amber: '#F59E0B',
    amberSoft: '#F2B86A',
    amberBg: 'rgba(245,158,11,0.15)',
    danger: '#EF4444',
    dangerBg: 'rgba(239,68,68,0.15)',
    sky: '#38BDF8',
    skyBg: 'rgba(56,189,248,0.15)',
    rose: '#FB7185',
    roseBg: 'rgba(251,113,133,0.15)',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    pitchDark: '#144B32',
    pitchLight: '#195B3D',
    pitchLine: 'rgba(248,250,252,0.55)',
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
