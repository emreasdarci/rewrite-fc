import allSeasonsRulesRaw from '../../../../data/rules/all_seasons_rules.json' with { type: 'json' };
import season1992_93Raw from '../../../../data/seasons/1992-93.json' with { type: 'json' };
import season1995_96Raw from '../../../../data/seasons/1995-96.json' with { type: 'json' };
import season2005_06Raw from '../../../../data/seasons/2005-06.json' with { type: 'json' };
import season2009_10Raw from '../../../../data/seasons/2009-10.json' with { type: 'json' };
import season2010_11Raw from '../../../../data/seasons/2010-11.json' with { type: 'json' };
import season2011_12Raw from '../../../../data/seasons/2011-12.json' with { type: 'json' };
import season2018_19Raw from '../../../../data/seasons/2018-19.json' with { type: 'json' };
import season2019_20Raw from '../../../../data/seasons/2019-20.json' with { type: 'json' };
import season2020_21Raw from '../../../../data/seasons/2020-21.json' with { type: 'json' };
import season2023_24Raw from '../../../../data/seasons/2023-24.json' with { type: 'json' };
import { parseAllSeasonsRules, type AllSeasonsRules, type SeasonRule } from '../schemas/rules.js';
import { parseSeasonData, type SeasonData } from '../schemas/season.js';

export const SUPPORTED_SEASON_KEYS = [
  '1992-93',
  '1995-96',
  '2005-06',
  '2009-10',
  '2010-11',
  '2011-12',
  '2018-19',
  '2019-20',
  '2020-21',
  '2023-24',
] as const;

export type SupportedSeasonKey = (typeof SUPPORTED_SEASON_KEYS)[number];

export const ALL_SEASONS_RULES: AllSeasonsRules = parseAllSeasonsRules(allSeasonsRulesRaw);

export const SEASON_RULES_BY_KEY: ReadonlyMap<string, SeasonRule> = new Map(
  ALL_SEASONS_RULES.seasons.map((rule) => [rule.seasonKey, rule]),
);

const RAW_SEASONS: readonly unknown[] = [
  season1992_93Raw,
  season1995_96Raw,
  season2005_06Raw,
  season2009_10Raw,
  season2010_11Raw,
  season2011_12Raw,
  season2018_19Raw,
  season2019_20Raw,
  season2020_21Raw,
  season2023_24Raw,
];

export const ALL_SEASONS_DATA: readonly SeasonData[] = RAW_SEASONS.map((raw) =>
  parseSeasonData(raw),
);

export const SEASON_DATA_BY_KEY: ReadonlyMap<string, SeasonData> = new Map(
  ALL_SEASONS_DATA.map((season) => [season.seasonKey, season]),
);

export function getSeasonRule(seasonKey: string): SeasonRule {
  const rule = SEASON_RULES_BY_KEY.get(seasonKey);
  if (!rule) {
    throw new Error(`Unknown season rule key: ${seasonKey}`);
  }
  return rule;
}

export function getSeasonData(seasonKey: string): SeasonData {
  const season = SEASON_DATA_BY_KEY.get(seasonKey);
  if (!season) {
    throw new Error(`Unknown season data key: ${seasonKey}`);
  }
  return season;
}
