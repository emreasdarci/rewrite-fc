import type { RefereeArchetype } from './referees.js';

export type MatchSide = 'home' | 'away';

export type MatchEventType =
  | 'PASS'
  | 'CHANCE'
  | 'SHOT'
  | 'SAVE'
  | 'GOAL'
  | 'FOUL'
  | 'YELLOW'
  | 'RED'
  | 'VAR_REVIEW'
  | 'SUB'
  | 'TACTIC_CHANGE'
  | 'MANAGER_REACTION';

export type Mentality =
  | 'ultra_defensive'
  | 'defensive'
  | 'balanced'
  | 'attacking'
  | 'all_out';

export interface TeamTactics {
  /** Fixed-point 0..10000 */
  press: number;
  /** Fixed-point 0..10000 */
  tempo: number;
  /** Fixed-point 0..10000 */
  width: number;
  /** Fixed-point 0..10000 */
  defensiveLine: number;
  mentality: Mentality;
}

export type PlayerRoleGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface MatchPlayerInput {
  id: string;
  name: string;
  position: PlayerRoleGroup;
  /** 1..100 */
  overall: number;
  /** Fixed-point 0..10000 (defaults to 10000) */
  stamina?: number;
  isForeign: boolean;
}

export interface MatchTeamInput {
  teamId: string;
  name: string;
  startingXI: readonly MatchPlayerInput[];
  bench: readonly MatchPlayerInput[];
  tactics: TeamTactics;
}

export type MatchCommand =
  | {
      type: 'SUB';
      step: number;
      side: MatchSide;
      outPlayerId: string;
      inPlayerId: string;
    }
  | {
      type: 'TACTIC_CHANGE';
      step: number;
      side: MatchSide;
      tactics: Partial<TeamTactics>;
    };

/** Integer pitch coordinates: x in [0, 1000], y in [0, 680]. */
export interface PitchPoint {
  x: number;
  y: number;
}

export interface MatchEvent {
  seq: number;
  step: number;
  minute: number;
  type: MatchEventType;
  side: MatchSide | 'neutral';
  actorPlayerId?: string;
  targetPlayerId?: string;
  /** 0 = home box, 1 = home def, 2 = midfield, 3 = away def, 4 = away box */
  zone: number;
  pitchPos: PitchPoint;
  detail?: string;
  varTriggered?: boolean;
  varOverturned?: boolean;
  reaction?: 'idle' | 'celebration' | 'protest';
}

export interface MatchSimulationInput {
  seed: number;
  varEnabled: boolean;
  referee: RefereeArchetype;
  home: MatchTeamInput;
  away: MatchTeamInput;
  commands?: readonly MatchCommand[];
  /** Number of decision steps across 90 minutes (default 210, range 180-240). */
  totalSteps?: number;
}

export interface MatchSimulationStats {
  totalSteps: number;
  homeShots: number;
  awayShots: number;
  homePossessionSteps: number;
  awayPossessionSteps: number;
  yellowCards: number;
  redCards: number;
  varReviews: number;
  rejectedSubs: number;
}

export interface MatchSimulationResult {
  seed: number;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  hashChain: string;
  stats: MatchSimulationStats;
  finalStamina: Record<string, number>;
}
