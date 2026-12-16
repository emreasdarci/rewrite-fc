export {
  FIXED_POINT_SCALE,
  createMulberry32,
  nextInt,
  deterministicShuffle,
} from './prng.js';

export {
  SeasonKeySchema,
  TieBreakCriterionSchema,
  ForeignRuleSchema,
  SuperFinalConfigSchema,
  SeasonRuleSchema,
  AllSeasonsRulesSchema,
  parseAllSeasonsRules,
  type TieBreakCriterion,
  type ForeignRule,
  type SuperFinalConfig,
  type SeasonRule,
  type AllSeasonsRules,
} from './schemas/rules.js';

export {
  BadgePatternSchema,
  ClubVisualsSchema,
  HistoricalBaselineSchema,
  SquadGenerationPolicySchema,
  KeyPlayerSchema,
  ClubDataSchema,
  TopScorerHistoricalSchema,
  SeasonDataSchema,
  parseSeasonData,
  type BadgePattern,
  type ClubVisuals,
  type HistoricalBaseline,
  type SquadGenerationPolicy,
  type KeyPlayer,
  type ClubData,
  type TopScorerHistorical,
  type SeasonData,
} from './schemas/season.js';

export {
  SUPPORTED_SEASON_KEYS,
  ALL_SEASONS_RULES,
  SEASON_RULES_BY_KEY,
  ALL_SEASONS_DATA,
  SEASON_DATA_BY_KEY,
  getSeasonRule,
  getSeasonData,
  type SupportedSeasonKey,
} from './data/seasons.js';

export {
  validateSquadRules,
  type TransferWindowPhase,
  type SquadPlayerRuleInfo,
  type ValidateSquadRulesInput,
  type SquadRuleViolationCode,
  type SquadRuleViolation,
  type ValidateSquadRulesResult,
} from './rules/squadRules.js';

export {
  generateFixtures,
  generateSuperFinalPlayoff,
  halvePointsRoundUp,
  type FixtureMatch,
  type FixtureRound,
  type GeneratedFixtures,
  type GenerateFixturesOptions,
  type SuperFinalStandingInput,
  type SuperFinalTeamSeed,
  type SuperFinalGroup,
  type SuperFinalPlayoff,
} from './fixtures/fixtureGenerator.js';

export {
  computeStandings,
  type CompletedMatchResult,
  type StandingRow,
} from './standings/standings.js';

export { sha256Hex, computeMatchHashChain } from './match/sha256.js';

export {
  RefereeArchetypeSchema,
  RefereeArchetypesFileSchema,
  REFEREE_ARCHETYPES_FILE,
  REFEREE_ARCHETYPES,
  getRefereeArchetype,
  type RefereeArchetype,
} from './match/referees.js';

export {
  simulateMatch,
} from './match/engine.js';

export type {
  MatchSide,
  MatchEventType,
  Mentality,
  TeamTactics,
  PlayerRoleGroup,
  MatchPlayerInput,
  MatchTeamInput,
  MatchCommand,
  PitchPoint,
  MatchEvent,
  MatchSimulationInput,
  MatchSimulationStats,
  MatchSimulationResult,
} from './match/types.js';

export {
  validateBalancedLedger,
  assertBalancedLedger,
  buildTransferLedgerEntries,
  sortLockUuids,
  type LedgerEntryInput,
  type BalancedLedgerValidation,
} from './economy/ledger.js';

export {
  getWeeklyTrainingEffect,
  type TrainingFocus,
  type TrainingScheduleEffect,
} from './economy/training.js';

export {
  MATCHDAY_KICKOFF_SLOTS,
  getKickoffSlotForMatchIndex,
  classifyInjuryRisk,
  evaluateIndividualTraining,
  evaluateMatchInjuryRisk,
  type IndividualTrainingFocus,
  type InjuryRiskTier,
  type KickoffSlot,
  type IndividualTrainingInput,
  type IndividualTrainingResult,
  type MatchInjuryRiskInput,
  type MatchInjuryRiskResult,
} from './economy/healthAndInjury.js';

export {
  generateScoutReport,
  type ScoutReportInput,
  type ScoutReport,
} from './economy/scout.js';

export {
  DEFAULT_LIVE_PACING_SECONDS,
  WsSubscribeMessageSchema,
  WsCommandMessageSchema,
  WsClientMessageSchema,
  canFinalizeWithFence,
  type WsClientMessage,
  type WsSnapshotMessage,
  type WsEventMessage,
  type WsAckMessage,
  type WsServerMessage,
} from './multiplayer/protocol.js';

export {
  PRESS_CONFERENCE_TEMPLATES,
  QUICK_REACTIONS,
  type PressConferenceTemplate,
  type QuickReaction,
} from './multiplayer/social.js';

export {
  normalizeForProfanityCheck,
  checkTurkishProfanity,
  computeEscalatingMuteDurationMs,
  type ProfanityCheckResult,
} from './multiplayer/moderation.js';

export {
  getAvailableEuropeanTiers,
  generateMidweekEuropeanFixtures,
  applyMidweekFatigue,
  type EuropeanCompetitionTier,
  type EuropeanFixture,
  type EuropeanCalendarResult,
} from './competitions/europeanCups.js';

export {
  runSeasonRollover,
  type RolloverPlayerInput,
  type RolloverPlayerOutput,
  type SeasonRolloverInput,
  type SeasonRolloverResult,
} from './rollover/seasonRollover.js';

export {
  computeCoachModifiers,
  buildCoachSeveranceLedgerEntries,
  buildCoachSigningLedgerEntries,
  buildCoachPoachingLedgerEntries,
  FREE_AGENT_COACH_POOL,
  type CoachTacticalStyle,
  type CoachProfile,
  type CoachModifiers,
  type FreeAgentCoachSeed,
} from './economy/coaches.js';

export {
  DEFAULT_INTERNATIONAL_BREAK_ROUNDS,
  buildMasterSeasonCalendar,
  selectInternationalCallUps,
  resolveInternationalDutyReturn,
  type MasterCalendarEventType,
  type MasterCalendarEvent,
  type MasterSeasonCalendar,
  type InternationalCandidatePlayer,
  type InternationalCallUpEntry,
  type InternationalBreakReport,
  type InternationalReturnOutcome,
} from './calendar/masterCalendar.js';

export {
  computeFixtureKickoffTimestamps,
  type ScheduleMode,
  type ScheduleConfig,
  type SchedulableFixtureInput,
  type ScheduledFixtureTime,
} from './calendar/scheduleCadence.js';

export {
  runPreMatchTeamTraining,
  type PreMatchTrainingFocus,
  type PreMatchPlayerState,
  type PreMatchTrainingInput,
  type PreMatchPlayerOutcome,
  type PreMatchTrainingResult,
} from './economy/preMatchTraining.js';

export {
  INTERNATIONAL_FOREIGN_MARKET,
  FRIENDLY_OPPONENTS,
  resolveDelayedTransferOffer,
  type InternationalMarketPlayer,
  type FriendlyOpponent,
  type DelayedOfferDecision,
  type ResolveDelayedOfferInput,
  type ResolveDelayedOfferResult,
} from './economy/preseasonCamp.js';

export {
  buildOpponentAnalysis,
  evaluateMatchPlanRisk,
  evaluateLockerRoomEffect,
  computeTimelineDivergence,
  generatePostMatchPressQuestions,
  type MatchPlanKey,
  type LockerSpeechKey,
  type OpponentAnalysisReport,
  type MatchPlanOutcome,
  type LockerSpeechOutcome,
  type TimelineDivergenceReport,
  type DynamicPressQuestion,
} from './narrativeEngine.js';
