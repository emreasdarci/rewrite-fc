import { FIXED_POINT_SCALE, createMulberry32, nextInt } from '../prng.js';
import { computeMatchHashChain } from './sha256.js';
import type {
  MatchCommand,
  MatchEvent,
  MatchPlayerInput,
  MatchSide,
  MatchSimulationInput,
  MatchSimulationResult,
  Mentality,
  PitchPoint,
  PlayerRoleGroup,
  TeamTactics,
} from './types.js';

interface RuntimePlayer {
  id: string;
  name: string;
  position: PlayerRoleGroup;
  overall: number;
  stamina: number;
  yellows: number;
  sentOff: boolean;
  usedSub: boolean;
}

interface RuntimeTeam {
  side: MatchSide;
  teamId: string;
  onPitch: RuntimePlayer[];
  bench: RuntimePlayer[];
  sentOffIds: Set<string>;
  tactics: TeamTactics;
}

const MENTALITY_ATTACK_MOD: Readonly<Record<Mentality, number>> = {
  ultra_defensive: -700,
  defensive: -350,
  balanced: 0,
  attacking: 400,
  all_out: 750,
};

const MENTALITY_DEFENSE_MOD: Readonly<Record<Mentality, number>> = {
  ultra_defensive: 750,
  defensive: 400,
  balanced: 0,
  attacking: -350,
  all_out: -700,
};

function clampInt(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function toRuntimePlayer(p: MatchPlayerInput): RuntimePlayer {
  return {
    id: p.id,
    name: p.name,
    position: p.position,
    overall: p.overall,
    stamina: clampInt(p.stamina ?? FIXED_POINT_SCALE, 0, FIXED_POINT_SCALE),
    yellows: 0,
    sentOff: false,
    usedSub: false,
  };
}

function effectivePlayerRating(p: RuntimePlayer): number {
  // Base rating in fixed-point: overall * 100 (e.g. 80 -> 8000)
  // Stamina factor: 7000 + (stamina * 3000) / 10000 => [0.70, 1.00]
  const staminaFactor = 7000 + Math.floor((p.stamina * 3000) / FIXED_POINT_SCALE);
  return Math.floor((p.overall * 100 * staminaFactor) / FIXED_POINT_SCALE);
}

function computeTeamRatings(team: RuntimeTeam): {
  attack: number;
  midfield: number;
  defense: number;
  gk: number;
} {
  let atkSum = 0;
  let atkCount = 0;
  let midSum = 0;
  let midCount = 0;
  let defSum = 0;
  let defCount = 0;
  let gkRating = 6500;

  for (const p of team.onPitch) {
    const r = effectivePlayerRating(p);
    if (p.position === 'GK') {
      gkRating = r;
    } else if (p.position === 'DEF') {
      defSum += r;
      defCount += 1;
    } else if (p.position === 'MID') {
      midSum += r;
      midCount += 1;
    } else {
      atkSum += r;
      atkCount += 1;
    }
  }

  // Numerical disadvantage penalty for red cards (each missing player costs 700 fp)
  const missingPlayers = Math.max(0, 11 - team.onPitch.length);
  const redCardPenalty = missingPlayers * 700;

  const avgAtk = atkCount > 0 ? Math.floor(atkSum / atkCount) : 6500;
  const avgMid = midCount > 0 ? Math.floor(midSum / midCount) : 6500;
  const avgDef = defCount > 0 ? Math.floor(defSum / defCount) : 6500;

  const tempoBonus = Math.floor((team.tactics.tempo - 5000) / 12);
  const widthBonus = Math.floor((team.tactics.width - 5000) / 16);
  const pressBonus = Math.floor((team.tactics.press - 5000) / 14);
  const lineBonus = Math.floor((team.tactics.defensiveLine - 5000) / 18);
  const homeAttackBonus = team.side === 'home' ? 280 : 0;
  const homeMidBonus = team.side === 'home' ? 180 : 0;

  return {
    attack: clampInt(
      avgAtk + MENTALITY_ATTACK_MOD[team.tactics.mentality] + tempoBonus + widthBonus + homeAttackBonus - redCardPenalty,
      2500,
      12000,
    ),
    midfield: clampInt(
      avgMid + pressBonus + homeMidBonus - redCardPenalty,
      2500,
      12000,
    ),
    defense: clampInt(
      avgDef + MENTALITY_DEFENSE_MOD[team.tactics.mentality] + lineBonus - redCardPenalty,
      2500,
      12000,
    ),
    gk: clampInt(gkRating, 2500, 12000),
  };
}

function zoneToPitchPoint(zone: number, rng: () => number): PitchPoint {
  // x in [0, 1000], y in [0, 680]
  const minX = zone * 200 + 20;
  const x = clampInt(minX + nextInt(rng, 160), 10, 990);
  const y = clampInt(80 + nextInt(rng, 520), 20, 660);
  return { x, y };
}

function pickPlayerByRoles(
  team: RuntimeTeam,
  preferred: readonly PlayerRoleGroup[],
  rng: () => number,
): RuntimePlayer | undefined {
  const candidates = team.onPitch.filter((p) => preferred.includes(p.position));
  const pool = candidates.length > 0 ? candidates : team.onPitch;
  if (pool.length === 0) return undefined;
  return pool[nextInt(rng, pool.length)];
}

function drainTeamStamina(team: RuntimeTeam): void {
  // Per-step drain: base 12 + press/tempo contribution (total ~14..26 per step -> ~3000..5500 over 210 steps)
  const drain =
    10 +
    Math.floor(team.tactics.press / 1200) +
    Math.floor(team.tactics.tempo / 1400);
  for (const p of team.onPitch) {
    const roleDrain = p.position === 'GK' ? Math.floor(drain / 3) : drain;
    p.stamina = Math.max(1500, p.stamina - roleDrain);
  }
}

/**
 * Pure deterministic Zone/Possession Hybrid Match Engine.
 * All probabilities use fixed-point integer arithmetic (scale 10000) and mulberry32 PRNG.
 */
export function simulateMatch(input: MatchSimulationInput): MatchSimulationResult {
  const totalSteps = clampInt(input.totalSteps ?? 210, 180, 240);
  const commands = input.commands ?? [];
  const rng = createMulberry32(input.seed);

  const home: RuntimeTeam = {
    side: 'home',
    teamId: input.home.teamId,
    onPitch: input.home.startingXI.map(toRuntimePlayer),
    bench: input.home.bench.map(toRuntimePlayer),
    sentOffIds: new Set<string>(),
    tactics: { ...input.home.tactics },
  };

  const away: RuntimeTeam = {
    side: 'away',
    teamId: input.away.teamId,
    onPitch: input.away.startingXI.map(toRuntimePlayer),
    bench: input.away.bench.map(toRuntimePlayer),
    sentOffIds: new Set<string>(),
    tactics: { ...input.away.tactics },
  };

  const commandsByStep = new Map<number, MatchCommand[]>();
  for (const cmd of commands) {
    const list = commandsByStep.get(cmd.step) ?? [];
    list.push(cmd);
    commandsByStep.set(cmd.step, list);
  }

  const events: MatchEvent[] = [];
  let seq = 1;
  let homeGoals = 0;
  let awayGoals = 0;
  let homeShots = 0;
  let awayShots = 0;
  let homePossessionSteps = 0;
  let awayPossessionSteps = 0;
  let yellowCards = 0;
  let redCards = 0;
  let varReviews = 0;
  let rejectedSubs = 0;

  let possession: MatchSide = nextInt(rng, 2) === 0 ? 'home' : 'away';
  let zone = 2; // midfield

  const pushEvent = (
    step: number,
    event: Omit<MatchEvent, 'seq' | 'step' | 'minute'>,
  ): void => {
    const minute = clampInt(Math.floor((step * 90) / totalSteps) + 1, 1, 90);
    events.push({
      seq: seq++,
      step,
      minute,
      ...event,
    });
  };

  for (let step = 0; step < totalSteps; step++) {
    // 1. Process scheduled commands for this step
    const stepCommands = commandsByStep.get(step);
    if (stepCommands) {
      for (const cmd of stepCommands) {
        const team = cmd.side === 'home' ? home : away;
        if (cmd.type === 'TACTIC_CHANGE') {
          team.tactics = { ...team.tactics, ...cmd.tactics };
          pushEvent(step, {
            type: 'TACTIC_CHANGE',
            side: cmd.side,
            zone,
            pitchPos: { x: 500, y: 660 },
            detail: `mentality=${team.tactics.mentality}`,
          });
        } else {
          // SUB command: cannot sub off a sent-off player
          if (team.sentOffIds.has(cmd.outPlayerId)) {
            rejectedSubs += 1;
            continue;
          }
          const outIdx = team.onPitch.findIndex((p) => p.id === cmd.outPlayerId);
          const inIdx = team.bench.findIndex(
            (p) => p.id === cmd.inPlayerId && !p.usedSub,
          );
          if (outIdx === -1 || inIdx === -1) {
            rejectedSubs += 1;
            continue;
          }
          const outPlayer = team.onPitch[outIdx]!;
          const inPlayer = team.bench[inIdx]!;
          inPlayer.usedSub = true;
          team.onPitch[outIdx] = inPlayer;
          team.bench.splice(inIdx, 1);
          pushEvent(step, {
            type: 'SUB',
            side: cmd.side,
            actorPlayerId: inPlayer.id,
            targetPlayerId: outPlayer.id,
            zone: 2,
            pitchPos: { x: 500, y: 670 },
            detail: `${outPlayer.id}->${inPlayer.id}`,
          });
        }
      }
    }

    // 2. Drain stamina
    drainTeamStamina(home);
    drainTeamStamina(away);

    if (possession === 'home') {
      homePossessionSteps += 1;
    } else {
      awayPossessionSteps += 1;
    }

    const attTeam = possession === 'home' ? home : away;
    const defTeam = possession === 'home' ? away : home;
    const attRatings = computeTeamRatings(attTeam);
    const defRatings = computeTeamRatings(defTeam);
    const pos = zoneToPitchPoint(zone, rng);

    // 3. Foul & Disciplinary Check (influenced by referee strictness & defending press)
    const foulProb = clampInt(
      320 + Math.floor(input.referee.strictness / 35) + Math.floor(defTeam.tactics.press / 45),
      250,
      950,
    );

    if (nextInt(rng, FIXED_POINT_SCALE) < foulProb) {
      const fouler = pickPlayerByRoles(defTeam, ['DEF', 'MID'], rng);
      const victim = pickPlayerByRoles(attTeam, ['FWD', 'MID'], rng);

      pushEvent(step, {
        type: 'FOUL',
        side: defTeam.side,
        actorPlayerId: fouler?.id,
        targetPlayerId: victim?.id,
        zone,
        pitchPos: pos,
      });

      if (fouler) {
        const cardRoll = nextInt(rng, FIXED_POINT_SCALE);
        const directRedThreshold = Math.floor(140 + input.referee.strictness / 80);
        const yellowThreshold = Math.floor(2400 + input.referee.strictness / 5);

        if (cardRoll < directRedThreshold) {
          // Direct red card candidate -> eligible for VAR if varEnabled
          let upheld = true;
          if (input.varEnabled && nextInt(rng, FIXED_POINT_SCALE) < input.referee.varReliance) {
            varReviews += 1;
            const overturnProb = Math.floor((FIXED_POINT_SCALE - input.referee.accuracy) / 2);
            upheld = nextInt(rng, FIXED_POINT_SCALE) >= overturnProb;
            pushEvent(step, {
              type: 'VAR_REVIEW',
              side: defTeam.side,
              actorPlayerId: fouler.id,
              zone,
              pitchPos: pos,
              detail: 'DIRECT_RED_CHECK',
              varTriggered: true,
              varOverturned: !upheld,
            });
          }

          if (upheld) {
            fouler.sentOff = true;
            defTeam.sentOffIds.add(fouler.id);
            defTeam.onPitch = defTeam.onPitch.filter((p) => p.id !== fouler.id);
            redCards += 1;
            pushEvent(step, {
              type: 'RED',
              side: defTeam.side,
              actorPlayerId: fouler.id,
              zone,
              pitchPos: pos,
              detail: 'DIRECT_RED',
            });
            pushEvent(step, {
              type: 'MANAGER_REACTION',
              side: defTeam.side,
              zone,
              pitchPos: { x: defTeam.side === 'home' ? 350 : 650, y: 675 },
              reaction: 'protest',
            });
          }
        } else if (cardRoll < yellowThreshold) {
          fouler.yellows += 1;
          yellowCards += 1;
          pushEvent(step, {
            type: 'YELLOW',
            side: defTeam.side,
            actorPlayerId: fouler.id,
            zone,
            pitchPos: pos,
            detail: fouler.yellows >= 2 ? 'SECOND_YELLOW' : 'FIRST_YELLOW',
          });

          // Second yellow -> RED. NEVER triggers standalone VAR!
          if (fouler.yellows >= 2) {
            fouler.sentOff = true;
            defTeam.sentOffIds.add(fouler.id);
            defTeam.onPitch = defTeam.onPitch.filter((p) => p.id !== fouler.id);
            redCards += 1;
            pushEvent(step, {
              type: 'RED',
              side: defTeam.side,
              actorPlayerId: fouler.id,
              zone,
              pitchPos: pos,
              detail: 'SECOND_YELLOW_RED',
            });
            pushEvent(step, {
              type: 'MANAGER_REACTION',
              side: defTeam.side,
              zone,
              pitchPos: { x: defTeam.side === 'home' ? 350 : 650, y: 675 },
              reaction: 'protest',
            });
          }
        }
      }

      continue;
    }

    // 4. Zone Progression / Chance / Shot
    const isAttackingBox =
      (possession === 'home' && zone === 4) ||
      (possession === 'away' && zone === 0);
    const isFinalThird =
      (possession === 'home' && zone === 3) ||
      (possession === 'away' && zone === 1);

    if (isAttackingBox) {
      const shooter = pickPlayerByRoles(attTeam, ['FWD', 'MID'], rng);
      const gk = pickPlayerByRoles(defTeam, ['GK'], rng);

      if (possession === 'home') {
        homeShots += 1;
      } else {
        awayShots += 1;
      }

      pushEvent(step, {
        type: 'SHOT',
        side: possession,
        actorPlayerId: shooter?.id,
        targetPlayerId: gk?.id,
        zone,
        pitchPos: pos,
      });

      // Calibrated fixed-point goal probability (~8.8% base per box shot -> ~2.7 goals/match)
      const ratingDiff = attRatings.attack - Math.floor((defRatings.gk + defRatings.defense) / 2);
      const goalProb = clampInt(880 + Math.floor(ratingDiff / 5), 350, 2400);

      if (nextInt(rng, FIXED_POINT_SCALE) < goalProb) {
        // Optional VAR goal check when varEnabled
        let goalAllowed = true;
        if (input.varEnabled && nextInt(rng, FIXED_POINT_SCALE) < Math.floor(input.referee.varReliance / 4)) {
          varReviews += 1;
          const disallowProb = 1200; // 12% of reviewed goals overturned (offside/foul)
          goalAllowed = nextInt(rng, FIXED_POINT_SCALE) >= disallowProb;
          pushEvent(step, {
            type: 'VAR_REVIEW',
            side: possession,
            actorPlayerId: shooter?.id,
            zone,
            pitchPos: pos,
            detail: 'GOAL_CHECK',
            varTriggered: true,
            varOverturned: !goalAllowed,
          });
        }

        if (goalAllowed) {
          if (possession === 'home') {
            homeGoals += 1;
          } else {
            awayGoals += 1;
          }
          pushEvent(step, {
            type: 'GOAL',
            side: possession,
            actorPlayerId: shooter?.id,
            zone,
            pitchPos: pos,
          });
          pushEvent(step, {
            type: 'MANAGER_REACTION',
            side: possession,
            zone,
            pitchPos: { x: possession === 'home' ? 350 : 650, y: 675 },
            reaction: 'celebration',
          });
          // Kickoff to conceded team at midfield
          possession = defTeam.side;
          zone = 2;
        } else {
          pushEvent(step, {
            type: 'MANAGER_REACTION',
            side: possession,
            zone,
            pitchPos: { x: possession === 'home' ? 350 : 650, y: 675 },
            reaction: 'protest',
          });
          possession = defTeam.side;
          zone = possession === 'home' ? 0 : 4;
        }
      } else {
        pushEvent(step, {
          type: 'SAVE',
          side: defTeam.side,
          actorPlayerId: gk?.id,
          targetPlayerId: shooter?.id,
          zone,
          pitchPos: pos,
        });
        possession = defTeam.side;
        zone = possession === 'home' ? 0 : 4;
      }
      continue;
    }

    if (isFinalThird) {
      const creator = pickPlayerByRoles(attTeam, ['MID', 'FWD'], rng);
      const diff = attRatings.attack - defRatings.defense;
      const chanceProb = clampInt(4800 + Math.floor(diff / 3), 2400, 7600);

      if (nextInt(rng, FIXED_POINT_SCALE) < chanceProb) {
        zone = possession === 'home' ? 4 : 0;
        pushEvent(step, {
          type: 'CHANCE',
          side: possession,
          actorPlayerId: creator?.id,
          zone,
          pitchPos: zoneToPitchPoint(zone, rng),
        });
      } else {
        possession = defTeam.side;
      }
      continue;
    }

    // Build-up / Midfield pass progression
    const passer = pickPlayerByRoles(attTeam, ['MID', 'DEF'], rng);
    const diff = attRatings.midfield - defRatings.midfield;
    const passProb = clampInt(5900 + Math.floor(diff / 4), 3500, 8200);

    if (nextInt(rng, FIXED_POINT_SCALE) < passProb) {
      const nextZone = possession === 'home' ? Math.min(4, zone + 1) : Math.max(0, zone - 1);
      zone = nextZone;
      pushEvent(step, {
        type: 'PASS',
        side: possession,
        actorPlayerId: passer?.id,
        zone,
        pitchPos: zoneToPitchPoint(zone, rng),
      });
    } else {
      possession = defTeam.side;
    }
  }

  const finalStamina: Record<string, number> = {};
  for (const p of [...home.onPitch, ...home.bench, ...away.onPitch, ...away.bench]) {
    finalStamina[p.id] = p.stamina;
  }

  const hashChain = computeMatchHashChain(input.seed, commands, events);

  return {
    seed: input.seed,
    homeGoals,
    awayGoals,
    events,
    hashChain,
    stats: {
      totalSteps,
      homeShots,
      awayShots,
      homePossessionSteps,
      awayPossessionSteps,
      yellowCards,
      redCards,
      varReviews,
      rejectedSubs,
    },
    finalStamina,
  };
}
