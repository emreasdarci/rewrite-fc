/* eslint-disable @typescript-eslint/no-require-imports */
import type { ImageSourcePropType } from 'react-native';

export const APP_LOGO: ImageSourcePropType = require('../../assets/rewrite-fc-logo.jpg') as ImageSourcePropType;

export interface ClubVisualAssets {
  logo: ImageSourcePropType;
  kitHome: ImageSourcePropType;
  kitAway: ImageSourcePropType;
}

export const CLUB_VISUAL_ASSETS: Readonly<Record<string, ClubVisualAssets>> = {
  'adana-demirspor': {
    logo: require('../../assets/visual-pack/clubs/adana-demirspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/adana-demirspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/adana-demirspor/kit_away_512.png') as ImageSourcePropType,
  },
  'akhisar-belediyespor': {
    logo: require('../../assets/visual-pack/clubs/akhisar-belediyespor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/akhisar-belediyespor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/akhisar-belediyespor/kit_away_512.png') as ImageSourcePropType,
  },
  'alanyaspor': {
    logo: require('../../assets/visual-pack/clubs/alanyaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/alanyaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/alanyaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'altay': {
    logo: require('../../assets/visual-pack/clubs/altay/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/altay/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/altay/kit_away_512.png') as ImageSourcePropType,
  },
  'ankaraspor': {
    logo: require('../../assets/visual-pack/clubs/ankaraspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/ankaraspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/ankaraspor/kit_away_512.png') as ImageSourcePropType,
  },
  'antalyaspor': {
    logo: require('../../assets/visual-pack/clubs/antalyaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/antalyaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/antalyaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'aydinspor': {
    logo: require('../../assets/visual-pack/clubs/aydinspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/aydinspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/aydinspor/kit_away_512.png') as ImageSourcePropType,
  },
  'bakirkoyspor': {
    logo: require('../../assets/visual-pack/clubs/bakirkoyspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/bakirkoyspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/bakirkoyspor/kit_away_512.png') as ImageSourcePropType,
  },
  'bb-erzurumspor': {
    logo: require('../../assets/visual-pack/clubs/bb-erzurumspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/bb-erzurumspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/bb-erzurumspor/kit_away_512.png') as ImageSourcePropType,
  },
  'besiktas': {
    logo: require('../../assets/visual-pack/clubs/besiktas/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/besiktas/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/besiktas/kit_away_512.png') as ImageSourcePropType,
  },
  'bucaspor': {
    logo: require('../../assets/visual-pack/clubs/bucaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/bucaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/bucaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'bursaspor': {
    logo: require('../../assets/visual-pack/clubs/bursaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/bursaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/bursaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'caykur-rizespor': {
    logo: require('../../assets/visual-pack/clubs/caykur-rizespor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/caykur-rizespor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/caykur-rizespor/kit_away_512.png') as ImageSourcePropType,
  },
  'denizlispor': {
    logo: require('../../assets/visual-pack/clubs/denizlispor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/denizlispor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/denizlispor/kit_away_512.png') as ImageSourcePropType,
  },
  'diyarbakirspor': {
    logo: require('../../assets/visual-pack/clubs/diyarbakirspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/diyarbakirspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/diyarbakirspor/kit_away_512.png') as ImageSourcePropType,
  },
  'eskisehirspor': {
    logo: require('../../assets/visual-pack/clubs/eskisehirspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/eskisehirspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/eskisehirspor/kit_away_512.png') as ImageSourcePropType,
  },
  'fatih-karagumruk': {
    logo: require('../../assets/visual-pack/clubs/fatih-karagumruk/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/fatih-karagumruk/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/fatih-karagumruk/kit_away_512.png') as ImageSourcePropType,
  },
  'fenerbahce': {
    logo: require('../../assets/visual-pack/clubs/fenerbahce/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/fenerbahce/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/fenerbahce/kit_away_512.png') as ImageSourcePropType,
  },
  'galatasaray': {
    logo: require('../../assets/visual-pack/clubs/galatasaray/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/galatasaray/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/galatasaray/kit_away_512.png') as ImageSourcePropType,
  },
  'gaziantep-fk': {
    logo: require('../../assets/visual-pack/clubs/gaziantep-fk/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/gaziantep-fk/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/gaziantep-fk/kit_away_512.png') as ImageSourcePropType,
  },
  'gaziantepspor': {
    logo: require('../../assets/visual-pack/clubs/gaziantepspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/gaziantepspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/gaziantepspor/kit_away_512.png') as ImageSourcePropType,
  },
  'genclerbirligi': {
    logo: require('../../assets/visual-pack/clubs/genclerbirligi/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/genclerbirligi/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/genclerbirligi/kit_away_512.png') as ImageSourcePropType,
  },
  'goztepe': {
    logo: require('../../assets/visual-pack/clubs/goztepe/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/goztepe/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/goztepe/kit_away_512.png') as ImageSourcePropType,
  },
  'hatayspor': {
    logo: require('../../assets/visual-pack/clubs/hatayspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/hatayspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/hatayspor/kit_away_512.png') as ImageSourcePropType,
  },
  'istanbul-basaksehir': {
    logo: require('../../assets/visual-pack/clubs/istanbul-basaksehir/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/istanbul-basaksehir/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/istanbul-basaksehir/kit_away_512.png') as ImageSourcePropType,
  },
  'istanbul-bb': {
    logo: require('../../assets/visual-pack/clubs/istanbul-bb/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/istanbul-bb/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/istanbul-bb/kit_away_512.png') as ImageSourcePropType,
  },
  'istanbulspor': {
    logo: require('../../assets/visual-pack/clubs/istanbulspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/istanbulspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/istanbulspor/kit_away_512.png') as ImageSourcePropType,
  },
  'kardemir-karabukspor': {
    logo: require('../../assets/visual-pack/clubs/kardemir-karabukspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/kardemir-karabukspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/kardemir-karabukspor/kit_away_512.png') as ImageSourcePropType,
  },
  'karsiyaka': {
    logo: require('../../assets/visual-pack/clubs/karsiyaka/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/karsiyaka/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/karsiyaka/kit_away_512.png') as ImageSourcePropType,
  },
  'kasimpasa': {
    logo: require('../../assets/visual-pack/clubs/kasimpasa/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/kasimpasa/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/kasimpasa/kit_away_512.png') as ImageSourcePropType,
  },
  'kayseri-erciyesspor': {
    logo: require('../../assets/visual-pack/clubs/kayseri-erciyesspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/kayseri-erciyesspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/kayseri-erciyesspor/kit_away_512.png') as ImageSourcePropType,
  },
  'kayserispor': {
    logo: require('../../assets/visual-pack/clubs/kayserispor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/kayserispor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/kayserispor/kit_away_512.png') as ImageSourcePropType,
  },
  'kocaelispor': {
    logo: require('../../assets/visual-pack/clubs/kocaelispor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/kocaelispor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/kocaelispor/kit_away_512.png') as ImageSourcePropType,
  },
  'konyaspor': {
    logo: require('../../assets/visual-pack/clubs/konyaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/konyaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/konyaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'malatyaspor': {
    logo: require('../../assets/visual-pack/clubs/malatyaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/malatyaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/malatyaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'manisaspor': {
    logo: require('../../assets/visual-pack/clubs/manisaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/manisaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/manisaspor/kit_away_512.png') as ImageSourcePropType,
  },
  'mersin-idman-yurdu': {
    logo: require('../../assets/visual-pack/clubs/mersin-idman-yurdu/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/mersin-idman-yurdu/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/mersin-idman-yurdu/kit_away_512.png') as ImageSourcePropType,
  },
  'mke-ankaragucu': {
    logo: require('../../assets/visual-pack/clubs/mke-ankaragucu/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/mke-ankaragucu/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/mke-ankaragucu/kit_away_512.png') as ImageSourcePropType,
  },
  'orduspor': {
    logo: require('../../assets/visual-pack/clubs/orduspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/orduspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/orduspor/kit_away_512.png') as ImageSourcePropType,
  },
  'pendikspor': {
    logo: require('../../assets/visual-pack/clubs/pendikspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/pendikspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/pendikspor/kit_away_512.png') as ImageSourcePropType,
  },
  'samsunspor': {
    logo: require('../../assets/visual-pack/clubs/samsunspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/samsunspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/samsunspor/kit_away_512.png') as ImageSourcePropType,
  },
  'sariyer': {
    logo: require('../../assets/visual-pack/clubs/sariyer/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/sariyer/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/sariyer/kit_away_512.png') as ImageSourcePropType,
  },
  'sivasspor': {
    logo: require('../../assets/visual-pack/clubs/sivasspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/sivasspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/sivasspor/kit_away_512.png') as ImageSourcePropType,
  },
  'trabzonspor': {
    logo: require('../../assets/visual-pack/clubs/trabzonspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/trabzonspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/trabzonspor/kit_away_512.png') as ImageSourcePropType,
  },
  'vanspor': {
    logo: require('../../assets/visual-pack/clubs/vanspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/vanspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/vanspor/kit_away_512.png') as ImageSourcePropType,
  },
  'yeni-malatyaspor': {
    logo: require('../../assets/visual-pack/clubs/yeni-malatyaspor/logo_128.png') as ImageSourcePropType,
    kitHome: require('../../assets/visual-pack/clubs/yeni-malatyaspor/kit_home_512.png') as ImageSourcePropType,
    kitAway: require('../../assets/visual-pack/clubs/yeni-malatyaspor/kit_away_512.png') as ImageSourcePropType,
  },
};

export const ORGANIZATION_LOGOS: Readonly<Record<string, ImageSourcePropType>> = {
  'basbakanlik-kupasi': require('../../assets/visual-pack/organizations/basbakanlik-kupasi/logo_128.png') as ImageSourcePropType,
  'cumhurbaskanligi-kupasi': require('../../assets/visual-pack/organizations/cumhurbaskanligi-kupasi/logo_128.png') as ImageSourcePropType,
  'fifa': require('../../assets/visual-pack/organizations/fifa/logo_128.png') as ImageSourcePropType,
  'intertoto-kupasi': require('../../assets/visual-pack/organizations/intertoto-kupasi/logo_128.png') as ImageSourcePropType,
  'kupa-galipleri-kupasi': require('../../assets/visual-pack/organizations/kupa-galipleri-kupasi/logo_128.png') as ImageSourcePropType,
  'super-kupa': require('../../assets/visual-pack/organizations/super-kupa/logo_128.png') as ImageSourcePropType,
  'super-lig': require('../../assets/visual-pack/organizations/super-lig/logo_128.png') as ImageSourcePropType,
  'turkiye-futbol-federasyonu': require('../../assets/visual-pack/organizations/turkiye-futbol-federasyonu/logo_128.png') as ImageSourcePropType,
  'turkiye-kupasi': require('../../assets/visual-pack/organizations/turkiye-kupasi/logo_128.png') as ImageSourcePropType,
  'uefa': require('../../assets/visual-pack/organizations/uefa/logo_128.png') as ImageSourcePropType,
  'uefa-avrupa-ligi': require('../../assets/visual-pack/organizations/uefa-avrupa-ligi/logo_128.png') as ImageSourcePropType,
  'uefa-konferans-ligi': require('../../assets/visual-pack/organizations/uefa-konferans-ligi/logo_128.png') as ImageSourcePropType,
  'uefa-kupasi': require('../../assets/visual-pack/organizations/uefa-kupasi/logo_128.png') as ImageSourcePropType,
  'uefa-sampiyonlar-ligi': require('../../assets/visual-pack/organizations/uefa-sampiyonlar-ligi/logo_128.png') as ImageSourcePropType,
};

const SLUG_ALIASES: Readonly<Record<string, string>> = {
  'ankaragucu': 'mke-ankaragucu',
  'rizespor': 'caykur-rizespor',
  'karagumruk': 'fatih-karagumruk',
  'erzurumspor': 'bb-erzurumspor',
  'ibb': 'istanbul-basaksehir',
  'basaksehir': 'istanbul-basaksehir',
};

export function getClubAssets(sourceKeyOrSlug?: string): ClubVisualAssets | undefined {
  if (!sourceKeyOrSlug) return undefined;
  const stripped = sourceKeyOrSlug.replace(/^[0-9]{4}-[0-9]{2}-/, '').toLowerCase();
  const direct = CLUB_VISUAL_ASSETS[stripped];
  if (direct) return direct;
  const alias = SLUG_ALIASES[stripped];
  return alias ? CLUB_VISUAL_ASSETS[alias] : undefined;
}
