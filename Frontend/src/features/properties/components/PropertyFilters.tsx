
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search,
  RotateCcw,
  SlidersHorizontal,
  ArrowDownUp,
  MapPin,
  Home,
  Banknote,
} from 'lucide-react';

import type {
  PropertySearchParams,
  PropertyType,
  ListingType,
} from '@/shared/api/types';

import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { Button } from '@/shared/ui/Button';
import { useCities } from '../hooks/useProperties';
import { resolveCityOption } from '../utils/cityNames';

export interface PropertyFiltersProps {
  filters: PropertySearchParams;
  onChange: (newFilters: PropertySearchParams) => void;
  onReset: () => void;
  className?: string;
}

const PROPERTY_TYPES: PropertyType[] = [
  'Apartment',
  'Villa',
  'Duplex',
  'Townhouse',
  'Office',
];

export const PropertyFilters: React.FC<PropertyFiltersProps> = ({
  filters,
  onChange,
  onReset,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl';
  const { data: cities = [] } = useCities();

  const handleTextChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    onChange({
      ...filters,
      Q: e.target.value || undefined,
      Page: 1,
    });
  };

  const handleCityChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const val = e.target.value;

    onChange({
      ...filters,
      City: val === 'All' ? undefined : val,
      Page: 1,
    });
  };

  const handleListingTypeChange = (
    listingType?: ListingType
  ) => {
    onChange({
      ...filters,
      ListingType: listingType,
      Page: 1,
    });
  };

  const handlePropertyTypeChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const val = e.target.value as PropertyType;

    onChange({
      ...filters,
      PropertyType: val ? [val] : undefined,
      Page: 1,
    });
  };

  const handleSortChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    onChange({
      ...filters,
      Sort: e.target.value || undefined,
      Page: 1,
    });
  };

  const handleMinPriceChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    onChange({
      ...filters,
      MinPrice: e.target.value
        ? Number(e.target.value)
        : undefined,
      Page: 1,
    });
  };

  const handleMaxPriceChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    onChange({
      ...filters,
      MaxPrice: e.target.value
        ? Number(e.target.value)
        : undefined,
      Page: 1,
    });
  };

  const currentType = filters.PropertyType?.[0] || '';

  const activeFiltersCount = [
    filters.Q,
    filters.City,
    filters.PropertyType?.length,
    filters.ListingType,
    filters.MinPrice,
    filters.MaxPrice,
  ].filter(Boolean).length;

  const listingOptions: {
    value: ListingType | undefined;
    label: string;
  }[] = [
    {
      value: undefined,
      label: t('property.allListingTypes'),
    },
    {
      value: 'Sale',
      label: t('property.forSale'),
    },
    {
      value: 'Rent',
      label: t('property.forRent'),
    },
  ];

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <SlidersHorizontal size={19} />
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              {isRTL ? 'ابحث عن عقارك' : 'Find Your Property'}
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              {isRTL
                ? 'استخدم الفلاتر للوصول إلى العقار المناسب.'
                : 'Use filters to find the property that suits you.'}
            </p>
          </div>
        </div>

        {activeFiltersCount > 0 && (
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600">
            {activeFiltersCount}{' '}
            {isRTL ? 'فلاتر نشطة' : 'Active filters'}
          </span>
        )}
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* Search + Listing Type + Sort */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          {/* Search */}
          <div className="lg:col-span-5">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
              <Search size={14} className="text-blue-600" />
              {isRTL ? 'ابحث عن عقار' : 'Search Properties'}
            </label>

            <Input
              value={filters.Q || ''}
              onChange={handleTextChange}
              placeholder={t('property.searchPlaceholder')}
              leftIcon={
                <Search className="h-4 w-4 text-slate-400" />
              }
            />
          </div>

          {/* Listing Type */}
          <div className="lg:col-span-4">
            <label className="mb-2 block text-xs font-bold text-slate-600">
              {isRTL ? 'نوع العرض' : 'Listing Type'}
            </label>

            <div className="flex min-h-[42px] items-center gap-1 rounded-xl bg-slate-100 p-1">
              {listingOptions.map((option) => {
                const isActive =
                  filters.ListingType === option.value;

                return (
                  <button
                    key={option.value ?? 'all'}
                    type="button"
                    onClick={() =>
                      handleListingTypeChange(option.value)
                    }
                    aria-pressed={isActive}
                    className={`min-h-[34px] flex-1 rounded-lg px-2 text-xs font-bold transition-all duration-200 ${
                      isActive
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort */}
          <div className="lg:col-span-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
              <ArrowDownUp size={14} className="text-blue-600" />
              {isRTL ? 'ترتيب النتائج' : 'Sort Results'}
            </label>

            <Select
              value={filters.Sort || 'newest'}
              onChange={handleSortChange}
              options={[
                {
                  label: t('property.newest'),
                  value: 'newest',
                },
                {
                  label: t('property.priceAsc'),
                  value: 'priceAsc',
                },
                {
                  label: t('property.priceDesc'),
                  value: 'priceDesc',
                },
              ]}
            />
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-slate-100" />

        {/* Additional Filters */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
          {/* City */}
          <div className="xl:col-span-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
              <MapPin size={14} className="text-blue-600" />
              {isRTL ? 'المدينة' : 'Location'}
            </label>

            <Select
              value={filters.City ? (resolveCityOption(filters.City, cities)?.value ?? filters.City) : 'All'}
              onChange={handleCityChange}
              options={[
                { label: t('property.allCities'), value: 'All' },
                ...cities.map((city) => ({
                  label: isRTL ? city.arabicName : city.englishName,
                  value: city.value,
                })),
              ]}
            />
          </div>

          {/* Property Type */}
          <div className="xl:col-span-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
              <Home size={14} className="text-blue-600" />
              {isRTL ? 'نوع العقار' : 'Property Type'}
            </label>

            <Select
              value={currentType}
              onChange={handlePropertyTypeChange}
              options={[
                {
                  label: t('property.allTypes'),
                  value: '',
                },
                ...PROPERTY_TYPES.map((type) => ({
                  label: t(`property.${type.toLowerCase()}`),
                  value: type,
                })),
              ]}
            />
          </div>

          {/* Price Range */}
          <div className="sm:col-span-2 xl:col-span-4">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
              <Banknote size={14} className="text-blue-600" />
              {isRTL ? 'نطاق السعر (جنيه)' : 'Price Range (EGP)'}
            </label>

            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0"
                placeholder={t('property.minPrice')}
                value={filters.MinPrice ?? ''}
                onChange={handleMinPriceChange}
              />

              <Input
                type="number"
                min="0"
                placeholder={t('property.maxPrice')}
                value={filters.MaxPrice ?? ''}
                onChange={handleMaxPriceChange}
              />
            </div>
          </div>

          {/* Reset */}
          <div className="sm:col-span-2 xl:col-span-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              block
              onClick={onReset}
              leftIcon={
                <RotateCcw
                  className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`}
                />
              }
            >
              {t('property.clearFilters')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
