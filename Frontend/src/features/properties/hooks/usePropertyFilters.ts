import { useSearchParams } from 'react-router-dom';
import { useMemo, useCallback } from 'react';
import type { PropertySearchParams, PropertyType, ListingType } from '@/shared/api/types';

export function usePropertyFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<PropertySearchParams>(() => {
    const q = searchParams.get('Q') || undefined;
    const city = searchParams.get('City') || undefined;
    const listingType = (searchParams.get('ListingType') as ListingType) || undefined;
    const pType = searchParams.get('PropertyType');
    const propertyType = pType ? ([pType] as PropertyType[]) : undefined;
    const minPriceStr = searchParams.get('MinPrice');
    const maxPriceStr = searchParams.get('MaxPrice');
    const minPrice = minPriceStr ? Number(minPriceStr) : undefined;
    const maxPrice = maxPriceStr ? Number(maxPriceStr) : undefined;
    const sort = searchParams.get('Sort') || 'newest';
    const pageStr = searchParams.get('Page');
    const page = pageStr ? Number(pageStr) : 1;
    const pageSize = 9;

    return {
      Q: q,
      City: city,
      ListingType: listingType,
      PropertyType: propertyType,
      MinPrice: minPrice,
      MaxPrice: maxPrice,
      Sort: sort,
      Page: page,
      PageSize: pageSize,
    };
  }, [searchParams]);

  const setFilters = useCallback(
    (newFilters: PropertySearchParams) => {
      const nextParams = new URLSearchParams();
      if (newFilters.Q) nextParams.set('Q', newFilters.Q);
      if (newFilters.City && newFilters.City !== 'All') nextParams.set('City', newFilters.City);
      if (newFilters.ListingType) nextParams.set('ListingType', newFilters.ListingType);
      if (newFilters.PropertyType && newFilters.PropertyType.length > 0) {
        nextParams.set('PropertyType', newFilters.PropertyType[0]);
      }
      if (newFilters.MinPrice != null) nextParams.set('MinPrice', String(newFilters.MinPrice));
      if (newFilters.MaxPrice != null) nextParams.set('MaxPrice', String(newFilters.MaxPrice));
      if (newFilters.Sort && newFilters.Sort !== 'newest') nextParams.set('Sort', newFilters.Sort);
      if (newFilters.Page && newFilters.Page > 1) nextParams.set('Page', String(newFilters.Page));

      setSearchParams(nextParams, { replace: true });
    },
    [setSearchParams]
  );

  const resetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  return { filters, setFilters, resetFilters };
}
