import { describe, expect, it } from 'vitest';
import { LISTING_TYPES, PROPERTY_STATUSES, PROPERTY_TYPES } from '../enumValues';

describe('frontend enum values match the ASP.NET string-enum contract', () => {
  it('uses the exact backend PropertyType enum names in filter and form options', () => {
    expect(PROPERTY_TYPES).toEqual(['Apartment', 'Villa', 'Office', 'Duplex', 'Townhouse']);
  });

  it('keeps listing type and property status values aligned with the API', () => {
    expect(LISTING_TYPES).toEqual(['Sale', 'Rent']);
    expect(PROPERTY_STATUSES).toEqual(['Available', 'Pending', 'Sold']);
  });
});
