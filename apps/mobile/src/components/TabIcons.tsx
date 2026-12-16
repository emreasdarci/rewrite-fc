import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabKey = 'merkez' | 'kadro' | 'taktik' | 'transfer' | 'lig';

export interface TabIconProps {
  tab: TabKey;
  color: string;
  size?: number;
}

export function TabIcon({ tab, color, size = 22 }: TabIconProps): React.JSX.Element {
  switch (tab) {
    case 'merkez':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H15V14H9V21H4C3.45 21 3 20.55 3 20V10.5Z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'kadro':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={9} cy={8} r={3.2} stroke={color} strokeWidth={1.8} />
          <Path
            d="M3.5 19C3.5 15.96 5.96 13.5 9 13.5C12.04 13.5 14.5 15.96 14.5 19"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Circle cx={16.5} cy={9.5} r={2.4} stroke={color} strokeWidth={1.6} />
          <Path
            d="M16.5 14C18.71 14 20.5 15.79 20.5 18"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'taktik':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={4} width={18} height={16} rx={2.5} stroke={color} strokeWidth={1.8} />
          <Path d="M12 4V20" stroke={color} strokeWidth={1.5} />
          <Circle cx={12} cy={12} r={2.8} stroke={color} strokeWidth={1.5} />
        </Svg>
      );
    case 'transfer':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M7 7H19M19 7L15 3M19 7L15 11"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M17 17H5M5 17L9 13M5 17L9 21"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'lig':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M8 4H16V10C16 12.21 14.21 14 12 14C9.79 14 8 12.21 8 10V4Z"
            stroke={color}
            strokeWidth={1.8}
          />
          <Path d="M12 14V19M8.5 19H15.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M8 6H5V8.5C5 9.88 6.12 11 7.5 11H8" stroke={color} strokeWidth={1.6} />
          <Path d="M16 6H19V8.5C19 9.88 17.88 11 16.5 11H16" stroke={color} strokeWidth={1.6} />
        </Svg>
      );
  }
}
