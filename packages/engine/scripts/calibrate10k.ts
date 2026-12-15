import {
  REFEREE_ARCHETYPES,
  getSeasonRule,
  simulateMatch,
  type MatchPlayerInput,
  type MatchTeamInput,
  type TeamTactics,
} from '../src/index.js';

const ERAS = ['1992-93', '2005-06', '2010-11', '2018-19', '2023-24'] as const;
const TOTAL_MATCHES = 10_000;

const TACTICS: TeamTactics = {
  press: 5500,
  tempo: 5500,
  width: 5000,
  defensiveLine: 5000,
  mentality: 'balanced',
};

function makeTeam(prefix: string, overall: number): MatchTeamInput {
  const roles: ReadonlyArray<MatchPlayerInput['position']> = [
    'GK',
    'DEF', 'DEF', 'DEF', 'DEF',
    'MID', 'MID', 'MID',
    'FWD', 'FWD', 'FWD',
  ];
  return {
    teamId: prefix,
    name: prefix,
    startingXI: roles.map((position, i) => ({
      id: `${prefix}-${i + 1}`,
      name: `${prefix}-${i + 1}`,
      position,
      overall,
      isForeign: i % 3 === 0,
    })),
    bench: [],
    tactics: TACTICS,
  };
}

function main(): void {
  const home = makeTeam('home', 80);
  const away = makeTeam('away', 80);

  let totalGoals = 0;
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let totalYellows = 0;
  let totalReds = 0;
  let totalVarReviews = 0;

  for (let i = 0; i < TOTAL_MATCHES; i++) {
    const seasonKey = ERAS[i % ERAS.length]!;
    const rule = getSeasonRule(seasonKey);
    const referee = REFEREE_ARCHETYPES[i % REFEREE_ARCHETYPES.length]!;

    const res = simulateMatch({
      seed: 100_000 + i,
      varEnabled: rule.varEnabled,
      referee,
      home,
      away,
    });

    totalGoals += res.homeGoals + res.awayGoals;
    totalYellows += res.stats.yellowCards;
    totalReds += res.stats.redCards;
    totalVarReviews += res.stats.varReviews;

    if (res.homeGoals > res.awayGoals) homeWins += 1;
    else if (res.homeGoals < res.awayGoals) awayWins += 1;
    else draws += 1;
  }

  const avgGoals = totalGoals / TOTAL_MATCHES;
  const homeWinPct = (homeWins / TOTAL_MATCHES) * 100;
  const drawPct = (draws / TOTAL_MATCHES) * 100;
  const awayWinPct = (awayWins / TOTAL_MATCHES) * 100;
  const avgYellows = totalYellows / TOTAL_MATCHES;
  const avgReds = totalReds / TOTAL_MATCHES;

  console.log('=== Rewrite FC 10,000-Match Calibration Report ===');
  console.log(`Matches Simulated : ${TOTAL_MATCHES}`);
  console.log(`Avg Goals / Match : ${avgGoals.toFixed(3)} (target: 2.400 - 3.100)`);
  console.log(`Home Win %        : ${homeWinPct.toFixed(2)}% (target: 38.00% - 52.00%)`);
  console.log(`Draw %            : ${drawPct.toFixed(2)}% (target: 20.00% - 30.00%)`);
  console.log(`Away Win %        : ${awayWinPct.toFixed(2)}%`);
  console.log(`Avg Yellows/Match : ${avgYellows.toFixed(3)} (target: 3.000 - 6.000)`);
  console.log(`Avg Reds / Match  : ${avgReds.toFixed(3)}`);
  console.log(`Total VAR Reviews : ${totalVarReviews}`);

  const failures: string[] = [];
  if (avgGoals < 2.4 || avgGoals > 3.1) {
    failures.push(`avgGoals ${avgGoals.toFixed(3)} out of [2.4, 3.1]`);
  }
  if (homeWinPct < 38 || homeWinPct > 52) {
    failures.push(`homeWinPct ${homeWinPct.toFixed(2)}% out of [38%, 52%]`);
  }
  if (drawPct < 20 || drawPct > 30) {
    failures.push(`drawPct ${drawPct.toFixed(2)}% out of [20%, 30%]`);
  }
  if (avgYellows < 3.0 || avgYellows > 6.0) {
    failures.push(`avgYellows ${avgYellows.toFixed(3)} out of [3.0, 6.0]`);
  }

  if (failures.length > 0) {
    console.error('CALIBRATION FAILED:', failures.join('; '));
    process.exit(1);
  }

  console.log('CALIBRATION PASSED: All distributions within target bands.');
}

main();
