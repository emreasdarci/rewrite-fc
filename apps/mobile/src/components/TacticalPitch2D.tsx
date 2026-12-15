import React from 'react';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { COLORS } from '../theme/colors';
import type { ClubKitPalette } from './Pitch3DScene';

export interface TacticalPitch2DProps {
  homeKit: ClubKitPalette;
  awayKit: ClubKitPalette;
}

const HOME_DOTS: ReadonlyArray<readonly [number, number]> = [
  [18, 90],
  [52, 34], [48, 70], [48, 110], [52, 146],
  [96, 48], [92, 90], [96, 132],
  [136, 40], [142, 90], [136, 140],
];

const AWAY_DOTS: ReadonlyArray<readonly [number, number]> = [
  [302, 90],
  [268, 34], [272, 70], [272, 110], [268, 146],
  [224, 48], [228, 90], [224, 132],
  [184, 40], [178, 90], [184, 140],
];

export function TacticalPitch2D({
  homeKit,
  awayKit,
}: TacticalPitch2DProps): React.JSX.Element {
  return (
    <Svg width="100%" height={180} viewBox="0 0 320 180">
      <Rect x={0} y={0} width={320} height={180} rx={10} fill={COLORS.pitchGrassDark} />
      <Rect x={8} y={8} width={304} height={164} fill="none" stroke={COLORS.pitchLine} strokeWidth={1.5} />
      <Line x1={160} y1={8} x2={160} y2={172} stroke={COLORS.pitchLine} strokeWidth={1.5} />
      <Circle cx={160} cy={90} r={22} fill="none" stroke={COLORS.pitchLine} strokeWidth={1.5} />

      {/* 11 Home Players */}
      {HOME_DOTS.map(([cx, cy], idx) => (
        <Circle
          key={`h-${idx}`}
          cx={cx}
          cy={cy}
          r={5.5}
          fill={homeKit.primaryColor}
          stroke={homeKit.secondaryColor}
          strokeWidth={1.8}
        />
      ))}

      {/* 11 Away Players */}
      {AWAY_DOTS.map(([cx, cy], idx) => (
        <Circle
          key={`a-${idx}`}
          cx={cx}
          cy={cy}
          r={5.5}
          fill={awayKit.primaryColor}
          stroke={awayKit.secondaryColor}
          strokeWidth={1.8}
        />
      ))}

      {/* Referee & Ball */}
      <Circle cx={160} cy={68} r={4.5} fill="#E5D138" stroke="#101827" strokeWidth={1.2} />
      <Circle cx={160} cy={90} r={3.5} fill="#FFFFFF" />
    </Svg>
  );
}
