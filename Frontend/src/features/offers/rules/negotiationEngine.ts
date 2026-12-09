import type { OfferStatus, PropertyStatus, UserType } from '@/shared/api/types';

export type OfferAction = 'counter' | 'accept' | 'reject';

export interface OfferActionSource {
  status?: OfferStatus | null;
  roundNumber?: number | null;
  latestPrice?: number | null;
  myOfferPrice?: number | null;
  [key: string]: unknown;
}

export interface PropertyActionSource {
  status?: PropertyStatus | null;
  [key: string]: unknown;
}

/**
 * Pure function governing all UI action buttons across the negotiation engine.
 *
 * Rules:
 * 1. If property status is "Sold", all offer actions are disabled globally (returns []).
 * 2. If offer status is terminal ("Accepted" or "Rejected"), actions are read-only for all roles (returns []).
 * 3. Round 1 / Pending:
 *    - Owner: ['counter', 'accept', 'reject'] (or ['accept', 'reject'] if roundNumber >= 2)
 *    - Seeker: ['reject'] (Withdraw only — seeker cannot accept their own initial offer)
 * 4. Round 2 / Countered (FINAL):
 *    - Seeker: ['accept', 'reject'] (Seeker CANNOT counter after owner's counter)
 *    - Owner: [] (Owner has no actions once counter is submitted)
 * 5. Other roles (e.g. Admin/Guest): []
 */
export function getAllowedActions(
  offer?: OfferActionSource | null,
  role?: UserType | string | null,
  property?: PropertyActionSource | null
): OfferAction[] {
  if (!offer || !role) return [];

  // 1. Property Sold disables all offer actions globally
  if (property?.status === 'Sold') {
    return [];
  }

  // 2. Terminal states are strictly read-only for both parties
  if (offer.status === 'Accepted' || offer.status === 'Rejected') {
    return [];
  }

  // 3. Round 1 (Pending)
  if (offer.status === 'Pending') {
    if (role === 'Owner') {
      // Defensive guard: never allow starting a 3rd round even if roundNumber >= 2
      return (offer.roundNumber ?? 1) >= 2
        ? ['accept', 'reject']
        : ['counter', 'accept', 'reject'];
    }
    if (role === 'Seeker') {
      // Seeker can only withdraw ('reject') their own pending offer
      return ['reject'];
    }
    return [];
  }

  // 4. Round 2 (Countered - FINAL)
  if (offer.status === 'Countered') {
    if (role === 'Seeker') {
      // Seeker can ONLY accept or reject (NO counter)
      return ['accept', 'reject'];
    }
    // Owner has no actions after submitting a counter
    return [];
  }

  return [];
}

/**
 * Helper to compute the authoritative current price to display everywhere
 * latestPrice = CounterPrice ?? InitialPrice
 */
export function computeLatestOfferPrice(
  counterPrice?: number | null,
  initialPrice?: number | null
): number {
  return counterPrice ?? initialPrice ?? 0;
}

export type PriceValidationResult =
  | { valid: true; value: number }
  | { valid: false; reason: 'required' | 'invalid' };

/**
 * Strictly parses and validates an offer/counter-offer price string.
 * Rejects empty strings, partial numeric strings (e.g. "100abc"), NaN, Infinity, 0, and negative values.
 */
export function validateOfferPrice(raw: string): PriceValidationResult {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return { valid: false, reason: 'required' };
  }
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return { valid: false, reason: 'invalid' };
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) {
    return { valid: false, reason: 'invalid' };
  }
  return { valid: true, value };
}
