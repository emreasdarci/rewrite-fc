import React from 'react';
import { SUPPORTED_SEASON_KEYS } from '@rewrite-fc/engine';
import { Match3DSpikeScreen } from './screens/Match3DSpikeScreen';

export interface MobileAppBootstrap {
  appName: string;
  bundleId: string;
  supportedSeasonsCount: number;
}

export function getMobileAppBootstrap(): MobileAppBootstrap {
  return {
    appName: 'Rewrite FC',
    bundleId: 'com.rewritefc.app',
    supportedSeasonsCount: SUPPORTED_SEASON_KEYS.length,
  };
}

export default function App(): React.JSX.Element {
  return <Match3DSpikeScreen />;
}
