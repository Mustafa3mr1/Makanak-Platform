import type { ListingType, PropertyStatus, PropertyType } from './types';

/** String enum names accepted and returned by the ASP.NET API. */
export const PROPERTY_TYPES = [
  'Apartment',
  'Villa',
  'Office',
  'Duplex',
  'Townhouse',
] as const satisfies readonly PropertyType[];

export const LISTING_TYPES = ['Sale', 'Rent'] as const satisfies readonly ListingType[];
export const PROPERTY_STATUSES = ['Available', 'Pending', 'Sold'] as const satisfies readonly PropertyStatus[];

export function isPropertyType(value: string): value is PropertyType {
  return (PROPERTY_TYPES as readonly string[]).includes(value);
}
