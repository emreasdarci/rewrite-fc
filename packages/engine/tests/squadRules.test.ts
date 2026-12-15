import { describe, expect, it } from 'vitest';
import {
  getSeasonRule,
  validateSquadRules,
  type SquadPlayerRuleInfo,
} from '../src/index.js';

function makePlayers(foreignCount: number, domesticCount: number): SquadPlayerRuleInfo[] {
  const players: SquadPlayerRuleInfo[] = [];
  for (let i = 0; i < foreignCount; i++) {
    players.push({ id: `f-${i + 1}`, isForeign: true });
  }
  for (let i = 0; i < domesticCount; i++) {
    players.push({ id: `d-${i + 1}`, isForeign: false });
  }
  return players;
}

describe('validateSquadRules across all 10 seasons', () => {
  it('1992-93 (3 foreign): allows 3/3/3 and rejects 4', () => {
    const rule = getSeasonRule('1992-93');

    const ok = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(3, 20),
      matchSquadPlayers: makePlayers(3, 15),
      onPitchPlayers: makePlayers(3, 8),
    });
    expect(ok.valid).toBe(true);

    const fail = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(4, 20),
      matchSquadPlayers: makePlayers(4, 14),
      onPitchPlayers: makePlayers(4, 7),
    });
    expect(fail.valid).toBe(false);
    expect(fail.violations.map((v) => v.code)).toEqual([
      'CONTRACT_FOREIGN_LIMIT_EXCEEDED',
      'MATCH_SQUAD_FOREIGN_LIMIT_EXCEEDED',
      'ON_PITCH_FOREIGN_LIMIT_EXCEEDED',
      'MIN_DOMESTIC_ON_PITCH_NOT_MET',
    ]);
  });

  it('1995-96 (3+1): allows 4 in squad with 3 on pitch, rejects 4 on pitch', () => {
    const rule = getSeasonRule('1995-96');

    const ok = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(4, 20),
      matchSquadPlayers: makePlayers(4, 14),
      onPitchPlayers: makePlayers(3, 8),
    });
    expect(ok.valid).toBe(true);

    const fail = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(4, 20),
      matchSquadPlayers: makePlayers(4, 14),
      onPitchPlayers: makePlayers(4, 7),
    });
    expect(fail.valid).toBe(false);
    expect(fail.violations.some((v) => v.code === 'ON_PITCH_FOREIGN_LIMIT_EXCEEDED')).toBe(true);
  });

  it('2005-06 (6 foreign), 2009-10 (6+2), 2010-11 (6+2+2)', () => {
    expect(
      validateSquadRules({
        rule: getSeasonRule('2005-06'),
        contractedPlayers: makePlayers(6, 18),
        matchSquadPlayers: makePlayers(6, 12),
        onPitchPlayers: makePlayers(6, 5),
      }).valid,
    ).toBe(true);

    expect(
      validateSquadRules({
        rule: getSeasonRule('2009-10'),
        contractedPlayers: makePlayers(8, 17),
        matchSquadPlayers: makePlayers(8, 10),
        onPitchPlayers: makePlayers(6, 5),
      }).valid,
    ).toBe(true);

    // 2010-11: 10 contracted, 8 in match squad, 6 on pitch
    expect(
      validateSquadRules({
        rule: getSeasonRule('2010-11'),
        contractedPlayers: makePlayers(10, 15),
        matchSquadPlayers: makePlayers(8, 10),
        onPitchPlayers: makePlayers(6, 5),
      }).valid,
    ).toBe(true);

    const failMatchSquad = validateSquadRules({
      rule: getSeasonRule('2010-11'),
      contractedPlayers: makePlayers(10, 15),
      matchSquadPlayers: makePlayers(9, 9),
      onPitchPlayers: makePlayers(6, 5),
    });
    expect(failMatchSquad.valid).toBe(false);
    expect(failMatchSquad.violations[0]?.code).toBe('MATCH_SQUAD_FOREIGN_LIMIT_EXCEEDED');
  });

  it('2011-12 (6+2 unlimited contracts): allows >10 contracted foreigners, enforces 8 squad / 6 pitch', () => {
    const rule = getSeasonRule('2011-12');
    const result = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(16, 12),
      matchSquadPlayers: makePlayers(8, 10),
      onPitchPlayers: makePlayers(6, 5),
    });
    expect(result.valid).toBe(true);
    expect(result.effectiveContractMax).toBeNull();
  });

  it('2018-19 & 2019-20 (14/11): allows 11 foreigners on pitch with 0 domestic', () => {
    for (const key of ['2018-19', '2019-20']) {
      const result = validateSquadRules({
        rule: getSeasonRule(key),
        contractedPlayers: makePlayers(14, 11),
        matchSquadPlayers: makePlayers(14, 7),
        onPitchPlayers: makePlayers(11, 0),
      });
      expect(result.valid).toBe(true);
    }
  });

  it('2020-21 mid-season 14 -> 16 foreign contract switch', () => {
    const rule = getSeasonRule('2020-21');

    const summer15 = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(15, 10),
      transferWindow: 'summer',
    });
    expect(summer15.valid).toBe(false);
    expect(summer15.effectiveContractMax).toBe(14);
    expect(summer15.violations[0]?.code).toBe('CONTRACT_FOREIGN_LIMIT_EXCEEDED');

    const winter16 = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(16, 10),
      matchSquadPlayers: makePlayers(14, 7),
      onPitchPlayers: makePlayers(8, 3),
      transferWindow: 'winter',
    });
    expect(winter16.valid).toBe(true);
    expect(winter16.effectiveContractMax).toBe(16);

    const winter17 = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(17, 10),
      transferWindow: 'winter',
    });
    expect(winter17.valid).toBe(false);
    expect(winter17.violations[0]?.code).toBe('CONTRACT_FOREIGN_LIMIT_EXCEEDED');
  });

  it('2023-24 (8+3): enforces min 3 domestic on pitch even with 10 players (red card edge case)', () => {
    const rule = getSeasonRule('2023-24');

    const valid8Plus3 = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(14, 11),
      matchSquadPlayers: makePlayers(14, 7),
      onPitchPlayers: makePlayers(8, 3),
    });
    expect(valid8Plus3.valid).toBe(true);

    // 8 foreign + 2 domestic (e.g. domestic player sent off without sub) violates minDomesticOnPitch
    const tenMenViolation = validateSquadRules({
      rule,
      contractedPlayers: makePlayers(14, 11),
      matchSquadPlayers: makePlayers(14, 7),
      onPitchPlayers: makePlayers(8, 2),
    });
    expect(tenMenViolation.valid).toBe(false);
    expect(tenMenViolation.violations.map((v) => v.code)).toEqual([
      'MIN_DOMESTIC_ON_PITCH_NOT_MET',
    ]);
  });
});
