import type { PropertyStatus, ListingType, PropertyType } from '@/shared/api/types';
import { PROPERTY_TYPES } from '@/shared/api/enumValues';
import type { BadgeVariant } from '@/shared/ui/Badge';

export interface StatusBadgeResult {
  label: string;
  variant: BadgeVariant;
}

/**
 * Returns badge label and visual variant following Binding Decision 2:
 * "Rented" is a UI display label shown ONLY when ListingType === "Rent" && status === "Sold"
 */
export function getPropertyStatusBadge(
  status?: PropertyStatus,
  listingType?: ListingType,
  t?: (key: string) => string
): StatusBadgeResult {
  if (status === 'Sold') {
    if (listingType === 'Rent') {
      return {
        label: t ? t('property.rented') : 'Rented',
        variant: 'neutral',
      };
    }
    return {
      label: t ? t('property.sold') : 'Sold',
      variant: 'error',
    };
  }
  if (status === 'Pending') {
    return {
      label: t ? t('property.pending') : 'Pending',
      variant: 'pending',
    };
  }
  return {
    label: t ? t('property.available') : 'Available',
    variant: 'success',
  };
}

export function getListingTypeBadge(
  listingType?: ListingType,
  t?: (key: string) => string
): StatusBadgeResult {
  if (listingType === 'Rent') {
    return {
      label: t ? t('property.forRent') : 'For Rent',
      variant: 'rent',
    };
  }
  return {
    label: t ? t('property.forSale') : 'For Sale',
    variant: 'sale',
  };
}

export function getPropertyTypeLabel(
  type?: PropertyType,
  t?: (key: string) => string
): string {
  if (!type) return '';
  if (!(PROPERTY_TYPES as readonly string[]).includes(type)) return type;
  const key = `property.${type.toLowerCase()}`;
  return t ? t(key) : type;
}

export function getPropertyTypeTranslationKey(type?: PropertyType): string | undefined {
  if (!type || !(PROPERTY_TYPES as readonly string[]).includes(type)) return undefined;
  return `property.${type.toLowerCase()}`;
}
