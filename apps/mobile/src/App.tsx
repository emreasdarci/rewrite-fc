import { SUPPORTED_SEASON_KEYS } from '@rewrite-fc/engine';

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
