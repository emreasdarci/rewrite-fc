export interface LedgerEntryInput {
  accountCode: string;
  amountMinor: bigint;
}

export interface BalancedLedgerValidation {
  valid: boolean;
  sumMinor: bigint;
  reason?: string;
}

/**
 * Validates double-entry ledger invariant: at least 2 entries and SUM(amountMinor) === 0n.
 */
export function validateBalancedLedger(
  entries: readonly LedgerEntryInput[],
): BalancedLedgerValidation {
  if (entries.length < 2) {
    return {
      valid: false,
      sumMinor: 0n,
      reason: 'Double-entry ledger transaction requires at least 2 entries.',
    };
  }

  let sum = 0n;
  for (const entry of entries) {
    sum += entry.amountMinor;
  }

  if (sum !== 0n) {
    return {
      valid: false,
      sumMinor: sum,
      reason: `Unbalanced ledger transaction: SUM(amountMinor) = ${sum.toString()} (must be 0).`,
    };
  }

  return { valid: true, sumMinor: 0n };
}

export function assertBalancedLedger(entries: readonly LedgerEntryInput[]): void {
  const result = validateBalancedLedger(entries);
  if (!result.valid) {
    throw new Error(result.reason ?? 'Unbalanced ledger transaction');
  }
}

/**
 * Builds balanced double-entry ledger lines for a club-to-club transfer fee.
 * Buyer is debited (-feeMinor), Seller is credited (+feeMinor), SUM === 0n.
 */
export function buildTransferLedgerEntries(
  buyerClubId: string,
  sellerClubId: string,
  feeMinor: bigint,
): LedgerEntryInput[] {
  if (feeMinor <= 0n) {
    throw new Error('Transfer fee must be a positive BigInt minor unit amount');
  }
  if (buyerClubId === sellerClubId) {
    throw new Error('Buyer and seller clubs must be different');
  }
  const entries: LedgerEntryInput[] = [
    { accountCode: `CLUB_CASH:${buyerClubId}`, amountMinor: -feeMinor },
    { accountCode: `CLUB_CASH:${sellerClubId}`, amountMinor: feeMinor },
  ];
  assertBalancedLedger(entries);
  return entries;
}

/**
 * Returns deduplicated UUIDs in canonical ascending lexicographical order
 * for deadlock-free PostgreSQL `SELECT ... FOR UPDATE` locking.
 */
export function sortLockUuids(uuids: readonly string[]): string[] {
  return Array.from(new Set(uuids)).sort((a, b) => a.localeCompare(b));
}
