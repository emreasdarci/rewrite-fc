import { z } from 'zod';
import { SeasonKeySchema } from './rules.js';

export const BadgePatternSchema = z.enum([
  'solid',
  'stripes',
  'halves',
  'hoops',
  'sash',
]);

export type BadgePattern = z.infer<typeof BadgePatternSchema>;

export const ClubVisualsSchema = z.object({
  badgeType: z.literal('color_shield_only'),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  pattern: BadgePatternSchema,
});

export type ClubVisuals = z.infer<typeof ClubVisualsSchema>;

export const HistoricalBaselineSchema = z.object({
  rank: z.number().int().positive(),
  played: z.number().int().nonnegative(),
  won: z.number().int().nonnegative(),
  drawn: z.number().int().nonnegative(),
  lost: z.number().int().nonnegative(),
  gf: z.number().int().nonnegative(),
  ga: z.number().int().nonnegative(),
  gd: z.number().int(),
  points: z.number().int().nonnegative(),
});

export type HistoricalBaseline = z.infer<typeof HistoricalBaselineSchema>;

export const SquadGenerationPolicySchema = z.object({
  targetSquadSize: z.number().int().positive(),
  autoFillMissingSlots: z.boolean(),
  calibratedTeamStrength: z.number().int().min(1).max(100),
});

export type SquadGenerationPolicy = z.infer<typeof SquadGenerationPolicySchema>;

export const KeyPlayerSchema = z.object({
  sourceKey: z.string().min(1),
  realName: z.string().min(1),
  aliasName: z.string().min(1),
  position: z.string().min(1),
  isForeign: z.boolean(),
  overall: z.number().int().min(1).max(100),
  verifiedCore: z.boolean(),
});

export type KeyPlayer = z.infer<typeof KeyPlayerSchema>;

export const ClubDataSchema = z.object({
  sourceKey: z.string().min(1),
  realName: z.string().min(1),
  aliasName: z.string().min(1),
  visuals: ClubVisualsSchema,
  reputation: z.number().int().min(1).max(100),
  budgetMinor: z.string().regex(/^[0-9]+$/),
  wageLimitMinor: z.string().regex(/^[0-9]+$/),
  manager: z.string().min(1).optional(),
  historicalBaseline: HistoricalBaselineSchema,
  squadGenerationPolicy: SquadGenerationPolicySchema,
  keyPlayers: z.array(KeyPlayerSchema),
});

export type ClubData = z.infer<typeof ClubDataSchema>;

export const TopScorerHistoricalSchema = z.object({
  name: z.string().min(1),
  club: z.string().min(1),
  goals: z.number().int().nonnegative(),
});

export type TopScorerHistorical = z.infer<typeof TopScorerHistoricalSchema>;

export const SeasonDataSchema = z.object({
  schemaVersion: z.literal(1),
  seasonKey: SeasonKeySchema,
  title: z.string().min(1),
  rulesRef: z.string().min(1).optional(),
  topScorerHistorical: TopScorerHistoricalSchema.optional(),
  clubs: z.array(ClubDataSchema).min(16).max(21),
});

export type SeasonData = z.infer<typeof SeasonDataSchema>;

export function parseSeasonData(raw: unknown): SeasonData {
  return SeasonDataSchema.parse(raw);
}
