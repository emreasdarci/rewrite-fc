import { z } from 'zod';
import refereeArchetypesRaw from '../../../../data/referees/referee_archetypes.json' with { type: 'json' };

export const RefereeArchetypeSchema = z.object({
  id: z.string().min(1),
  codeName: z.string().min(1),
  accuracy: z.number().int().min(0).max(10000),
  strictness: z.number().int().min(0).max(10000),
  pressureResistance: z.number().int().min(0).max(10000),
  varReliance: z.number().int().min(0).max(10000),
  advantageFlow: z.number().int().min(0).max(10000),
});

export type RefereeArchetype = z.infer<typeof RefereeArchetypeSchema>;

export const RefereeArchetypesFileSchema = z.object({
  schemaVersion: z.literal(1),
  policy: z.string().min(1),
  archetypes: z.array(RefereeArchetypeSchema).min(1),
});

export const REFEREE_ARCHETYPES_FILE = RefereeArchetypesFileSchema.parse(
  refereeArchetypesRaw,
);

export const REFEREE_ARCHETYPES: readonly RefereeArchetype[] =
  REFEREE_ARCHETYPES_FILE.archetypes;

export function getRefereeArchetype(id: string): RefereeArchetype {
  const found = REFEREE_ARCHETYPES.find((r) => r.id === id);
  if (!found) {
    throw new Error(`Unknown referee archetype id: ${id}`);
  }
  return found;
}
