/**
 * =========================================================================================
 * NEGOTIATION ENGINE TEST MATRIX
 * =========================================================================================
 * Total test cases = 24 combinations (2 Property Statuses x 4 Offer Statuses x 3 User Roles)
 *
 * -----------------------------------------------------------------------------------------
 * #  | Property Status | Offer Status | User Role | Expected Actions
 * -----------------------------------------------------------------------------------------
 * 01 | Available       | Pending      | Owner     | ['counter', 'accept', 'reject']
 * 02 | Available       | Pending      | Seeker    | ['reject'] (Withdraw only)
 * 03 | Available       | Pending      | Admin     | []
 * 04 | Available       | Countered    | Owner     | []
 * 05 | Available       | Countered    | Seeker    | ['accept', 'reject'] (NO counter allowed)
 * 06 | Available       | Countered    | Admin     | []
 * 07 | Available       | Accepted     | Owner     | [] (Terminal)
 * 08 | Available       | Accepted     | Seeker    | [] (Terminal)
 * 09 | Available       | Accepted     | Admin     | [] (Terminal)
 * 10 | Available       | Rejected     | Owner     | [] (Terminal)
 * 11 | Available       | Rejected     | Seeker    | [] (Terminal)
 * 12 | Available       | Rejected     | Admin     | [] (Terminal)
 * 13 | Sold            | Pending      | Owner     | [] (Disabled globally)
 * 14 | Sold            | Pending      | Seeker    | [] (Disabled globally)
 * 15 | Sold            | Pending      | Admin     | [] (Disabled globally)
 * 16 | Sold            | Countered    | Owner     | [] (Disabled globally)
 * 17 | Sold            | Countered    | Seeker    | [] (Disabled globally)
 * 18 | Sold            | Countered    | Admin     | [] (Disabled globally)
 * 19 | Sold            | Accepted     | Owner     | [] (Disabled globally)
 * 20 | Sold            | Accepted     | Seeker    | [] (Disabled globally)
 * 21 | Sold            | Accepted     | Admin     | [] (Disabled globally)
 * 22 | Sold            | Rejected     | Owner     | [] (Disabled globally)
 * 23 | Sold            | Rejected     | Seeker    | [] (Disabled globally)
 * 24 | Sold            | Rejected     | Admin     | [] (Disabled globally)
 * =========================================================================================
 */

import { describe, it, expect } from 'vitest';
import { getAllowedActions, computeLatestOfferPrice, validateOfferPrice } from './negotiationEngine';
import type { OfferStatus, PropertyStatus, UserType } from '@/shared/api/types';

describe('getAllowedActions - Comprehensive Negotiation Matrix', () => {
  const offerStatuses: OfferStatus[] = ['Pending', 'Countered', 'Accepted', 'Rejected'];
  const roles: UserType[] = ['Owner', 'Seeker', 'Admin'];

  describe('Property is Available', () => {
    const property = { status: 'Available' as PropertyStatus };

    it('Case 01: Owner on Pending offer can counter, accept, and reject', () => {
      const actions = getAllowedActions({ status: 'Pending', roundNumber: 1 }, 'Owner', property);
      expect(actions).toEqual(['counter', 'accept', 'reject']);
    });

    it('Case 02: Seeker on Pending offer can only withdraw (reject)', () => {
      const actions = getAllowedActions({ status: 'Pending', roundNumber: 1 }, 'Seeker', property);
      expect(actions).toEqual(['reject']);
      expect(actions).not.toContain('accept');
    });

    it('Prevents Owner from starting a 3rd round even if roundNumber >= 2 on Pending', () => {
      const actions = getAllowedActions({ status: 'Pending', roundNumber: 2 }, 'Owner', property);
      expect(actions).toEqual(['accept', 'reject']);
      expect(actions).not.toContain('counter');
    });

    it('Case 03: Admin on Pending offer has no actions', () => {
      const actions = getAllowedActions({ status: 'Pending', roundNumber: 1 }, 'Admin', property);
      expect(actions).toEqual([]);
    });

    it('Case 04: Owner on Countered offer (Round 2) has NO actions', () => {
      const actions = getAllowedActions({ status: 'Countered', roundNumber: 2 }, 'Owner', property);
      expect(actions).toEqual([]);
    });

    it('Case 05: Seeker on Countered offer (Round 2) can ONLY accept or reject (NO counter)', () => {
      const actions = getAllowedActions({ status: 'Countered', roundNumber: 2 }, 'Seeker', property);
      expect(actions).toEqual(['accept', 'reject']);
      expect(actions).not.toContain('counter');
    });

    it('Case 06: Admin on Countered offer has no actions', () => {
      const actions = getAllowedActions({ status: 'Countered', roundNumber: 2 }, 'Admin', property);
      expect(actions).toEqual([]);
    });

    it('Case 07-09: Accepted offer is terminal and read-only for Owner, Seeker, Admin', () => {
      roles.forEach((role) => {
        const actions = getAllowedActions({ status: 'Accepted' }, role, property);
        expect(actions).toEqual([]);
      });
    });

    it('Case 10-12: Rejected offer is terminal and read-only for Owner, Seeker, Admin', () => {
      roles.forEach((role) => {
        const actions = getAllowedActions({ status: 'Rejected' }, role, property);
        expect(actions).toEqual([]);
      });
    });
  });

  describe('Property is Sold (Global Lockout)', () => {
    const property = { status: 'Sold' as PropertyStatus };

    it('Case 13-24: Property Sold disables all offer actions for every combination', () => {
      offerStatuses.forEach((offerStatus) => {
        roles.forEach((role) => {
          const actions = getAllowedActions({ status: offerStatus }, role, property);
          expect(actions).toEqual([]);
        });
      });
    });
  });

  describe('Edge cases (null / undefined handling)', () => {
    it('returns empty array if offer is null or undefined', () => {
      expect(getAllowedActions(null, 'Owner', { status: 'Available' })).toEqual([]);
      expect(getAllowedActions(undefined, 'Seeker', { status: 'Available' })).toEqual([]);
    });

    it('returns empty array if role is null or undefined', () => {
      expect(getAllowedActions({ status: 'Pending' }, null, { status: 'Available' })).toEqual([]);
      expect(getAllowedActions({ status: 'Pending' }, undefined, { status: 'Available' })).toEqual([]);
    });
  });

  describe('computeLatestOfferPrice', () => {
    it('returns counterPrice when present', () => {
      expect(computeLatestOfferPrice(3200000, 3000000)).toBe(3200000);
    });

    it('falls back to initialPrice when counterPrice is null/undefined', () => {
      expect(computeLatestOfferPrice(null, 3000000)).toBe(3000000);
      expect(computeLatestOfferPrice(undefined, 3000000)).toBe(3000000);
    });

    it('returns 0 if both are null or undefined', () => {
      expect(computeLatestOfferPrice(null, null)).toBe(0);
    });
  });

  describe('validateOfferPrice', () => {
    it('accepts positive numbers and comma-formatted strings', () => {
      expect(validateOfferPrice('2800000')).toEqual({ valid: true, value: 2800000 });
      expect(validateOfferPrice('2,800,000.50')).toEqual({ valid: true, value: 2800000.5 });
    });

    it('rejects empty or whitespace-only input as required', () => {
      expect(validateOfferPrice('')).toEqual({ valid: false, reason: 'required' });
      expect(validateOfferPrice('   ')).toEqual({ valid: false, reason: 'required' });
    });

    it('rejects zero, negative, and malformed numeric strings as invalid', () => {
      expect(validateOfferPrice('0')).toEqual({ valid: false, reason: 'invalid' });
      expect(validateOfferPrice('-5000')).toEqual({ valid: false, reason: 'invalid' });
      expect(validateOfferPrice('100abc')).toEqual({ valid: false, reason: 'invalid' });
      expect(validateOfferPrice('abc')).toEqual({ valid: false, reason: 'invalid' });
    });
  });
});
