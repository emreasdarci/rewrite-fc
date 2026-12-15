import { z } from 'zod';

export const SeasonKeySchema = z.string().regex(/^[0-9]{4}-[0-9]{2}$/);

export const TieBreakCriterionSchema = z.enum([
  'points',
  'goalDiff',
  'goalsFor',
  'headToHead',
]);

export type TieBreakCriterion = z.infer<typeof TieBreakCriterionSchema>;

export const ForeignRuleSchema = z.object({
  label: z.string().min(1),
  contractMax: z.number().int().nonnegative().nullable(),
  winterWindowContractMax: z.number().int().nonnegative().optional(),
  matchSquadMax: z.number().int().nonnegative(),
  onPitchMax: z.number().int().nonnegative(),
  minDomesticOnPitch: z.number().int().nonnegative(),
});

export type ForeignRule = z.infer<typeof ForeignRuleSchema>;

export const SuperFinalConfigSchema = z.object({
  championshipGroupSize: z.number().int().positive(),
  europeGroupSize: z.number().int().positive(),
  halvePointsRoundUp: z.boolean(),
  rounds: z.number().int().positive(),
});

export type SuperFinalConfig = z.infer<typeof SuperFinalConfigSchema>;

export const SeasonRuleSchema = z.object({
  seasonKey: SeasonKeySchema,
  title: z.string().min(1),
  teamCount: z.number().int().min(16).max(21),
  regularRounds: z.number().int().positive(),
  matchesPerTeam: z.number().int().positive().optional(),
  hasByeWeek: z.boolean(),
  hasSuperFinal: z.boolean(),
  superFinalConfig: SuperFinalConfigSchema.optional(),
  relegationCount: z.number().int().nonnegative(),
  relegationOptionalHistorical: z.boolean().optional(),
  varEnabled: z.boolean(),
  backpassRule: z.boolean().optional(),
  tieBreakOrder: z.array(TieBreakCriterionSchema).min(1),
  foreignRule: ForeignRuleSchema,
  economyMultiplier: z.number().int().positive(),
  currencyDisplay: z.string().min(1),
  confidenceScore: z.number().int().min(0).max(100),
});

export type SeasonRule = z.infer<typeof SeasonRuleSchema>;

export const AllSeasonsRulesSchema = z.object({
  schemaVersion: z.literal(1),
  seasons: z.array(SeasonRuleSchema).length(10),
});

export type AllSeasonsRules = z.infer<typeof AllSeasonsRulesSchema>;

export function parseAllSeasonsRules(raw: unknown): AllSeasonsRules {
  return AllSeasonsRulesSchema.parse(raw);
}
