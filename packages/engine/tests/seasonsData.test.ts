import { describe, expect, it } from 'vitest';
import {
  ALL_SEASONS_DATA,
  ALL_SEASONS_RULES,
  SUPPORTED_SEASON_KEYS,
  getSeasonData,
  getSeasonRule,
} from '../src/index.js';

describe('10-season rules and dataset Zod validation', () => {
  it('loads and validates all 10 season rules', () => {
    expect(ALL_SEASONS_RULES.schemaVersion).toBe(1);
    expect(ALL_SEASONS_RULES.seasons).toHaveLength(10);

    for (const key of SUPPORTED_SEASON_KEYS) {
      const rule = getSeasonRule(key);
      expect(rule.seasonKey).toBe(key);
    }
  });

  it('loads and validates all 10 season datasets matching rule team counts', () => {
    expect(ALL_SEASONS_DATA).toHaveLength(10);

    for (const key of SUPPORTED_SEASON_KEYS) {
      const rule = getSeasonRule(key);
      const season = getSeasonData(key);

      expect(season.seasonKey).toBe(key);
      expect(season.clubs).toHaveLength(rule.teamCount);

      for (const club of season.clubs) {
        expect(club.realName.length).toBeGreaterThan(0);
        expect(club.aliasName.length).toBeGreaterThan(0);
        expect(club.visuals.badgeType).toBe('color_shield_only');
        expect(BigInt(club.budgetMinor)).toBeGreaterThan(0n);
        expect(BigInt(club.wageLimitMinor)).toBeGreaterThan(0n);
      }
    }
  });

  it('enforces era VAR toggle (OFF pre-2018-19, ON from 2018-19 onward)', () => {
    const preVar = ['1992-93', '1995-96', '2005-06', '2009-10', '2010-11', '2011-12'];
    const varEra = ['2018-19', '2019-20', '2020-21', '2023-24'];

    for (const key of preVar) {
      expect(getSeasonRule(key).varEnabled).toBe(false);
    }
    for (const key of varEra) {
      expect(getSeasonRule(key).varEnabled).toBe(true);
    }
  });
});
