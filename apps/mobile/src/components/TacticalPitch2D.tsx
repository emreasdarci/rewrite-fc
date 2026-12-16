import React from 'react';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import type { ClubKitPalette } from './Pitch3DScene';

export interface TacticalPitch2DProps {
  homeKit: ClubKitPalette;
  awayKit: ClubKitPalette;
  /** 0..100 normalized ball X/Y position for smooth interpolation */
  ballX?: number;
  ballY?: number;
  /** Active ball-carrier jersey number (home 1-11) */
  carrierIndex?: number;
}

const HOME_POS: ReadonlyArray<readonly [number, number, number]> = [
  [22, 100, 1],
  [62, 34, 3], [56, 76, 4], [56, 124, 5], [62, 166, 2],
  [118, 52, 8], [108, 100, 6], [118, 148, 10],
  [172, 42, 11], [182, 100, 9], [172, 158, 7],
];

const AWAY_POS: ReadonlyArray<readonly [number, number, number]> = [
  [338, 100, 1],
  [298, 34, 2], [304, 76, 4], [304, 124, 5], [298, 166, 3],
  [242, 52, 8], [252, 100, 6], [242, 148, 10],
  [196, 46, 7], [192, 100, 9], [196, 154, 11],
];

export function TacticalPitch2D({
  homeKit,
  awayKit,
  ballX = 54,
  ballY = 48,
  carrierIndex = 7,
}: TacticalPitch2DProps): React.JSX.Element {
  const bx = 16 + (ballX / 100) * 328;
  const by = 14 + (ballY / 100) * 172;

  return (
    <Svg width="100%" height={216} viewBox="0 0 360 200">
      <Defs>
        <RadialGradient id="floodlight" cx="50%" cy="50%" r="62%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.07} />
          <Stop offset="75%" stopColor="#000000" stopOpacity={0.0} />
          <Stop offset="100%" stopColor="#040A14" stopOpacity={0.38} />
        </RadialGradient>
      </Defs>

      {/* Striped dark-emerald turf */}
      <Rect x={0} y={0} width={360} height={200} rx={14} fill="#12452E" />
      {[0, 60, 120, 180, 240, 300].map((x) => (
        <Rect key={x} x={x} y={0} width={30} height={200} fill="#165237" />
      ))}

      {/* Stadium floodlight vignette */}
      <Rect x={0} y={0} width={360} height={200} rx={14} fill="url(#floodlight)" />

      {/* Crisp white pitch markings */}
      <Rect x={10} y={10} width={340} height={180} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.5} />
      <Line x1={180} y1={10} x2={180} y2={190} stroke="rgba(248,250,252,0.75)" strokeWidth={1.5} />
      <Circle cx={180} cy={100} r={26} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.5} />
      <Circle cx={180} cy={100} r={2.2} fill="#F8FAFC" />

      {/* Left Penalty & 6-yard Box */}
      <Rect x={10} y={48} width={50} height={104} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.4} />
      <Rect x={10} y={72} width={18} height={56} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.3} />
      <Circle cx={44} cy={100} r={1.8} fill="#F8FAFC" />

      {/* Right Penalty & 6-yard Box */}
      <Rect x={300} y={48} width={50} height={104} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.4} />
      <Rect x={332} y={72} width={18} height={56} fill="none" stroke="rgba(248,250,252,0.75)" strokeWidth={1.3} />
      <Circle cx={316} cy={100} r={1.8} fill="#F8FAFC" />

      {/* Home Players */}
      {HOME_POS.map(([px, py, num], idx) => {
        const isCarrier = idx === carrierIndex;
        const dx = idx === 0 ? 0 : (ballX - 50) * 0.28;
        const dy = idx === 0 ? 0 : (ballY - 50) * 0.12;
        const cx = px + dx;
        const cy = py + dy;

        return (
          <React.Fragment key={`h-${num}`}>
            {/* Drop shadow */}
            <Circle cx={cx} cy={cy + 2.5} r={8.5} fill="rgba(0,0,0,0.35)" />
            {/* Active ball-carrier highlight ring */}
            {isCarrier && (
              <Circle
                cx={cx}
                cy={cy}
                r={12.5}
                fill="none"
                stroke="#67D5A1"
                strokeWidth={2}
                strokeDasharray="4 2"
              />
            )}
            {/* Stamina arc */}
            <Path
              d={`M ${cx - 8.5} ${cy} A 8.5 8.5 0 1 1 ${cx + 8.5} ${cy}`}
              fill="none"
              stroke="#10B981"
              strokeWidth={1.6}
            />
            {/* Jersey disc */}
            <Circle
              cx={cx}
              cy={cy}
              r={7.5}
              fill={homeKit.primaryColor}
              stroke={homeKit.secondaryColor}
              strokeWidth={1.8}
            />
            <SvgText
              x={cx}
              y={cy + 2.8}
              fill="#F8FAFC"
              fontSize={7.5}
              fontWeight="800"
              textAnchor="middle"
            >
              {num}
            </SvgText>
          </React.Fragment>
        );
      })}

      {/* Away Players */}
      {AWAY_POS.map(([px, py, num], idx) => {
        const dx = idx === 0 ? 0 : (ballX - 50) * 0.24;
        const dy = idx === 0 ? 0 : (ballY - 50) * 0.1;
        const cx = px + dx;
        const cy = py + dy;

        return (
          <React.Fragment key={`a-${num}`}>
            <Circle cx={cx} cy={cy + 2.5} r={8.5} fill="rgba(0,0,0,0.35)" />
            <Circle
              cx={cx}
              cy={cy}
              r={7.5}
              fill={awayKit.primaryColor}
              stroke={awayKit.secondaryColor}
              strokeWidth={1.8}
            />
            <SvgText
              x={cx}
              y={cy + 2.8}
              fill="#F8FAFC"
              fontSize={7.5}
              fontWeight="800"
              textAnchor="middle"
            >
              {num}
            </SvgText>
          </React.Fragment>
        );
      })}

      {/* Ball motion trail + shadow + ball */}
      <Line
        x1={bx - 16}
        y1={by + 4}
        x2={bx}
        y2={by}
        stroke="rgba(248,250,252,0.35)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Circle cx={bx + 1} cy={by + 2.5} r={4.2} fill="rgba(0,0,0,0.45)" />
      <Circle cx={bx} cy={by} r={4} fill="#FFFFFF" stroke="#0B1120" strokeWidth={0.9} />
    </Svg>
  );
}
