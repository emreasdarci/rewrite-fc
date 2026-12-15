import type { ForeignRule, SeasonRule } from '../schemas/rules.js';

export type TransferWindowPhase = 'summer' | 'winter';

export interface SquadPlayerRuleInfo {
  id: string;
  isForeign: boolean;
}

export interface ValidateSquadRulesInput {
  rule: SeasonRule | ForeignRule;
  /** All contracted players in the club's registered squad. */
  contractedPlayers: readonly SquadPlayerRuleInfo[];
  /** Players selected in the matchday squad (starting XI + bench). Optional if validating contracts only. */
  matchSquadPlayers?: readonly SquadPlayerRuleInfo[];
  /** Players currently on the pitch (e.g. starting XI or live 11). Optional if validating contracts only. */
  onPitchPlayers?: readonly SquadPlayerRuleInfo[];
  /** Transfer window phase; 'winter' activates winterWindowContractMax (e.g. 2020-21 14 -> 16). */
  transferWindow?: TransferWindowPhase;
}

export type SquadRuleViolationCode =
  | 'CONTRACT_FOREIGN_LIMIT_EXCEEDED'
  | 'MATCH_SQUAD_FOREIGN_LIMIT_EXCEEDED'
  | 'ON_PITCH_FOREIGN_LIMIT_EXCEEDED'
  | 'MIN_DOMESTIC_ON_PITCH_NOT_MET';

export interface SquadRuleViolation {
  code: SquadRuleViolationCode;
  message: string;
  actual: number;
  limit: number;
}

export interface ValidateSquadRulesResult {
  valid: boolean;
  effectiveContractMax: number | null;
  violations: SquadRuleViolation[];
  counts: {
    contractedForeign: number;
    contractedDomestic: number;
    matchSquadForeign: number;
    matchSquadDomestic: number;
    onPitchForeign: number;
    onPitchDomestic: number;
  };
}

function isSeasonRule(rule: SeasonRule | ForeignRule): rule is SeasonRule {
  return 'foreignRule' in rule;
}

function countForeignAndDomestic(players: readonly SquadPlayerRuleInfo[]): {
  foreign: number;
  domestic: number;
} {
  let foreign = 0;
  let domestic = 0;
  for (const player of players) {
    if (player.isForeign) {
      foreign += 1;
    } else {
      domestic += 1;
    }
  }
  return { foreign, domestic };
}

/**
 * Validates club squad, matchday squad, and on-pitch lineups against
 * the historical foreign/domestic quota rules for any of the 10 supported seasons.
 */
export function validateSquadRules(
  input: ValidateSquadRulesInput,
): ValidateSquadRulesResult {
  const foreignRule: ForeignRule = isSeasonRule(input.rule)
    ? input.rule.foreignRule
    : input.rule;
  const phase: TransferWindowPhase = input.transferWindow ?? 'summer';

  const effectiveContractMax =
    phase === 'winter' && foreignRule.winterWindowContractMax !== undefined
      ? foreignRule.winterWindowContractMax
      : foreignRule.contractMax;

  const contracted = countForeignAndDomestic(input.contractedPlayers);
  const matchSquad = input.matchSquadPlayers
    ? countForeignAndDomestic(input.matchSquadPlayers)
    : { foreign: 0, domestic: 0 };
  const onPitch = input.onPitchPlayers
    ? countForeignAndDomestic(input.onPitchPlayers)
    : { foreign: 0, domestic: 0 };

  const violations: SquadRuleViolation[] = [];

  if (effectiveContractMax !== null && contracted.foreign > effectiveContractMax) {
    violations.push({
      code: 'CONTRACT_FOREIGN_LIMIT_EXCEEDED',
      message: `Contracted foreign players (${contracted.foreign}) exceed limit (${effectiveContractMax}) for rule "${foreignRule.label}".`,
      actual: contracted.foreign,
      limit: effectiveContractMax,
    });
  }

  if (
    input.matchSquadPlayers !== undefined &&
    matchSquad.foreign > foreignRule.matchSquadMax
  ) {
    violations.push({
      code: 'MATCH_SQUAD_FOREIGN_LIMIT_EXCEEDED',
      message: `Matchday squad foreign players (${matchSquad.foreign}) exceed limit (${foreignRule.matchSquadMax}) for rule "${foreignRule.label}".`,
      actual: matchSquad.foreign,
      limit: foreignRule.matchSquadMax,
    });
  }

  if (input.onPitchPlayers !== undefined) {
    if (onPitch.foreign > foreignRule.onPitchMax) {
      violations.push({
        code: 'ON_PITCH_FOREIGN_LIMIT_EXCEEDED',
        message: `On-pitch foreign players (${onPitch.foreign}) exceed limit (${foreignRule.onPitchMax}) for rule "${foreignRule.label}".`,
        actual: onPitch.foreign,
        limit: foreignRule.onPitchMax,
      });
    }

    if (onPitch.domestic < foreignRule.minDomesticOnPitch) {
      violations.push({
        code: 'MIN_DOMESTIC_ON_PITCH_NOT_MET',
        message: `On-pitch domestic players (${onPitch.domestic}) below minimum (${foreignRule.minDomesticOnPitch}) for rule "${foreignRule.label}".`,
        actual: onPitch.domestic,
        limit: foreignRule.minDomesticOnPitch,
      });
    }
  }

  return {
    valid: violations.length === 0,
    effectiveContractMax,
    violations,
    counts: {
      contractedForeign: contracted.foreign,
      contractedDomestic: contracted.domestic,
      matchSquadForeign: matchSquad.foreign,
      matchSquadDomestic: matchSquad.domestic,
      onPitchForeign: onPitch.foreign,
      onPitchDomestic: onPitch.domestic,
    },
  };
}
