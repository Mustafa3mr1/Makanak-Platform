
import React from 'react';
import { useTranslation } from 'react-i18next';
import { UseFormReturn } from 'react-hook-form';
import {
  Building2,
  Home,
  KeyRound,
  Tag,
  Wallet,
} from 'lucide-react';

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
  const { t, i18n } = useTranslation();

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const isRTL = i18n.dir() === 'rtl';

  const currentListingType = watch('listingType');

  const propertyTypes: PropertyType[] = [
    'Apartment',
    'Villa',
    'Duplex',
    'Townhouse',
    'Office',
  ];

  const listingOptions = [
    {
      value: 'Sale' as ListingType,
      label: t('property.forSale'),
      icon: <Tag size={20} />,
    },
    {
      value: 'Rent' as ListingType,
      label: t('property.forRent'),
      icon: <KeyRound size={20} />,
    },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-7">
      {/* Section Heading */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Building2 size={23} />
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-slate-800">
            {isRTL ? 'المعلومات الأساسية' : 'Basic Information'}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {isRTL
              ? 'أدخل البيانات الأساسية للعقار الذي تريد عرضه.'
              : 'Enter the essential details of the property you want to list.'}
          </p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Property Title */}
        <div className="space-y-2">
          <Input
            label={t('property.listingTitle')}
            placeholder={t('property.listingTitlePlaceholder')}
            required
            error={errors.title?.message}
            {...register('title')}
          />
        </div>

        {/* Listing Type */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Wallet size={17} className="text-blue-600" />
            <label className="text-sm font-bold text-slate-700">
              {t('property.listingType')}
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {listingOptions.map((option) => {
              const isSelected = currentListingType === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setValue('listingType', option.value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  aria-pressed={isSelected}
                  className={`group flex min-h-[76px] items-center justify-center gap-3 rounded-2xl border-2 p-4 text-sm font-bold transition-all duration-200 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm shadow-blue-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600'
                    }`}
                  >
                    {option.icon}
                  </span>

                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Property Type */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Home size={17} className="text-blue-600" />
            <span className="text-sm font-bold text-slate-700">
              {t('property.propertyType')}
            </span>
          </div>

          <Select
            label=""
            options={propertyTypes.map((pt) => ({
              label: t(`property.${pt.toLowerCase()}`),
              value: pt,
            }))}
            error={errors.propertyType?.message}
            {...register('propertyType')}
          />
        </div>

        {/* Price */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Wallet size={18} />
            </div>

            <div>
              <h4 className="text-sm font-extrabold text-slate-800">
                {t('property.price')}
              </h4>
              <p className="text-xs text-slate-500">
                {isRTL
                  ? 'حدد السعر بالجنيه المصري'
                  : 'Set the price in Egyptian Pounds'}
              </p>
            </div>
          </div>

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
      </div>
    </div>
  );
};
