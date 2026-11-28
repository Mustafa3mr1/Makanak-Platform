import React from 'react';
import { useTranslation } from 'react-i18next';
import { UseFormReturn } from 'react-hook-form';
import type { PropertyType, ListingType } from '@/shared/api/types';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';

export interface PropertyFormData {
  title: string;
  description: string;
  price: number;
  listingType: ListingType;
  propertyType: PropertyType;
  city: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  latitude?: number;
  longitude?: number;
  features: string[];
}

export const PropertyFormStep1Basic: React.FC<{
  form: UseFormReturn<PropertyFormData>;
}> = ({ form }) => {
  const { t } = useTranslation();
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const currentListingType = watch('listingType');
  const propertyTypes: PropertyType[] = ['Apartment', 'Villa', 'Duplex', 'Townhouse', 'Office'];

  return (
    <div className="space-y-5">
      {/* Title */}
      <Input
        label={t('property.listingTitle')}
        placeholder={t('property.listingTitlePlaceholder')}
        required
        error={errors.title?.message}
        {...register('title')}
      />

      {/* Listing Type Toggle (Sale vs Rent) */}
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-text-primary">
          {t('property.listingType')}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setValue('listingType', 'Sale')}
            className={`p-3 rounded-xl border text-center font-bold text-sm transition-all ${
              currentListingType === 'Sale'
                ? 'border-primary bg-primary text-white shadow-xs'
                : 'border-line bg-surface text-text-secondary hover:bg-slate-50'
            }`}
          >
            {t('property.forSale')}
          </button>
          <button
            type="button"
            onClick={() => setValue('listingType', 'Rent')}
            className={`p-3 rounded-xl border text-center font-bold text-sm transition-all ${
              currentListingType === 'Rent'
                ? 'border-primary bg-primary text-white shadow-xs'
                : 'border-line bg-surface text-text-secondary hover:bg-slate-50'
            }`}
          >
            {t('property.forRent')}
          </button>
        </div>
      </div>

      {/* Property Type Dropdown */}
      <Select
        label={t('property.propertyType')}
        options={propertyTypes.map((pt) => ({
          label: t(`property.${pt.toLowerCase()}`),
          value: pt,
        }))}
        error={errors.propertyType?.message}
        {...register('propertyType')}
      />

      {/* Price (EGP) */}
      <Input
        label={`${t('property.price')} (EGP)`}
        type="number"
        step="1000"
        placeholder="e.g. 3,500,000"
        required
        error={errors.price?.message}
        {...register('price', { valueAsNumber: true })}
      />
    </div>
  );
};
