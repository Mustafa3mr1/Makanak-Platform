import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, RotateCcw } from 'lucide-react';
import type { PropertySearchParams, PropertyType, ListingType } from '@/shared/api/types';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { Button } from '@/shared/ui/Button';

export interface PropertyFiltersProps {
  filters: PropertySearchParams;
  onChange: (newFilters: PropertySearchParams) => void;
  onReset: () => void;
  className?: string;
}

const CITIES = ['All', '6th of October', 'Alexandria', 'Cairo', 'Downtown', 'El Gouna', 'Giza', 'Maadi', 'Nasr City', 'New Cairo', 'North Coast', 'Sheikh Zayed', 'Smart Village'];
const PROPERTY_TYPES: PropertyType[] = ['Apartment', 'Villa', 'Duplex', 'Townhouse', 'Office'];

export const PropertyFilters: React.FC<PropertyFiltersProps> = ({
  filters,
  onChange,
  onReset,
  className = '',
}) => {
  const { t } = useTranslation();

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, Q: e.target.value || undefined, Page: 1 });
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onChange({ ...filters, City: val === 'All' ? undefined : val, Page: 1 });
  };

  const handleListingTypeChange = (listingType?: ListingType) => {
    onChange({ ...filters, ListingType: listingType, Page: 1 });
  };

  const handlePropertyTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as PropertyType;
    onChange({
      ...filters,
      PropertyType: val ? [val] : undefined,
      Page: 1,
    });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...filters, Sort: e.target.value || undefined, Page: 1 });
  };

  const currentType = filters.PropertyType?.[0] || '';

  return (
    <div className={`p-5 bg-surface border border-line rounded-card shadow-soft space-y-4 ${className}`}>
      {/* Top Row: Search + Listing Type Toggle + Sort */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="md:col-span-5">
          <Input
            value={filters.Q || ''}
            onChange={handleTextChange}
            placeholder={t('property.searchPlaceholder')}
            leftIcon={<Search className="w-4 h-4 text-text-muted" />}
          />
        </div>

        {/* Listing Type Toggle (All, Sale, Rent) */}
        <div className="md:col-span-4 flex items-center p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => handleListingTypeChange(undefined)}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              !filters.ListingType
                ? 'bg-white text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('property.allListingTypes')}
          </button>
          <button
            type="button"
            onClick={() => handleListingTypeChange('Sale')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filters.ListingType === 'Sale'
                ? 'bg-white text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('property.forSale')}
          </button>
          <button
            type="button"
            onClick={() => handleListingTypeChange('Rent')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filters.ListingType === 'Rent'
                ? 'bg-white text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('property.forRent')}
          </button>
        </div>

        {/* Sort Select */}
        <div className="md:col-span-3">
          <Select
            value={filters.Sort || 'newest'}
            onChange={handleSortChange}
            options={[
              { label: t('property.newest'), value: 'newest' },
              { label: t('property.priceAsc'), value: 'priceAsc' },
              { label: t('property.priceDesc'), value: 'priceDesc' },
            ]}
          />
        </div>
      </div>

      {/* Second Row: City + Property Type + Price Range + Reset */}
      <div className="grid grid-cols-2 md:grid-cols-12 gap-3 items-center pt-1 border-t border-line">
        {/* City Filter */}
        <div className="col-span-1 md:col-span-3">
          <Select
            value={filters.City || 'All'}
            onChange={handleCityChange}
            options={CITIES.map((c) => ({
              label: c === 'All' ? t('property.allCities') : t('cities.' + c, c),
              value: c,
            }))}
          />
        </div>

        {/* Property Type */}
        <div className="col-span-1 md:col-span-3">
          <Select
            value={currentType}
            onChange={handlePropertyTypeChange}
            options={[
              { label: t('property.allTypes'), value: '' },
              ...PROPERTY_TYPES.map((pt) => ({
                label: t(`property.${pt.toLowerCase()}`),
                value: pt,
              })),
            ]}
          />
        </div>

        {/* Min Price */}
        <div className="col-span-1 md:col-span-2">
          <Input
            type="number"
            placeholder={t('property.minPrice')}
            value={filters.MinPrice ?? ''}
            onChange={(e) =>
              onChange({
                ...filters,
                MinPrice: e.target.value ? Number(e.target.value) : undefined,
                Page: 1,
              })
            }
          />
        </div>

        {/* Max Price */}
        <div className="col-span-1 md:col-span-2">
          <Input
            type="number"
            placeholder={t('property.maxPrice')}
            value={filters.MaxPrice ?? ''}
            onChange={(e) =>
              onChange({
                ...filters,
                MaxPrice: e.target.value ? Number(e.target.value) : undefined,
                Page: 1,
              })
            }
          />
        </div>

        {/* Reset Filters */}
        <div className="col-span-2 md:col-span-2 flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="md"
            block
            onClick={onReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5 rtl-mirror" />}
          >
            {t('property.clearFilters')}
          </Button>
        </div>
      </div>
    </div>
  );
};
