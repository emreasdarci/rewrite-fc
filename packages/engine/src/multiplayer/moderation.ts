const TURKISH_CHAR_MAP: Readonly<Record<string, string>> = {
  ı: 'i',
  İ: 'i',
  ş: 's',
  Ş: 's',
  ç: 'c',
  Ç: 'c',
  ö: 'o',
  Ö: 'o',
  ü: 'u',
  Ü: 'u',
  ğ: 'g',
  Ğ: 'g',
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

// Base normalized Turkish profanity & severe insult roots (used strictly for client-side blocking)
const BLOCKED_TERMS: readonly string[] = [
  'amk',
  'aq',
  'orospu',
  'pic',
  'siktir',
  'sikim',
  'yarrak',
  'gavat',
  'ibne',
  'kahpe',
  'pezevenk',
  'gerizekali',
  'aptal',
];

/**
 * Normalizes Turkish diacritics, leetspeak, spacing/punctuation evasion,
 * and repeated characters (e.g. "s.1.k.t.i.r" or "a m k k k" -> "siktir", "amk").
 */
export function normalizeForProfanityCheck(raw: string): string {
  const lower = raw.toLowerCase();
  let mapped = '';
  for (const ch of lower) {
    mapped += TURKISH_CHAR_MAP[ch] ?? ch;
  }
  // Remove spaces, punctuation, symbols so spaced evasion ("a m k", "s.i.k") is caught
  const alphaOnly = mapped.replace(/[^a-z]/g, '');
  // Collapse consecutive repeated characters ("siiikkk" -> "sik")
  return alphaOnly.replace(/(.)\1+/g, '$1');
}

export interface ProfanityCheckResult {
  blocked: boolean;
  matchedTerm?: string;
  normalized: string;
}

export function checkTurkishProfanity(text: string): ProfanityCheckResult {
  const normalized = normalizeForProfanityCheck(text);
  for (const term of BLOCKED_TERMS) {
    if (normalized.includes(term)) {
      return { blocked: true, matchedTerm: term, normalized };
    }
  }
  return { blocked: false, normalized };
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Server-enforced escalating mute/ban durations:
 * - Strikes 1-2: 0 (warning only)
 * - Strike 3: 1 hour
 * - Strike 4: 24 hours (1 day)
 * - Strike 5: 7 days (1 week)
 * - Strike 6+: 90 days (3 months)
 */
export function computeEscalatingMuteDurationMs(strikeCount: number): number {
  if (strikeCount <= 2) return 0;
  if (strikeCount === 3) return HOUR_MS;
  if (strikeCount === 4) return DAY_MS;
  if (strikeCount === 5) return 7 * DAY_MS;
  return 90 * DAY_MS;
}
