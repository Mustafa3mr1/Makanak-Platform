import React from 'react';
import { useTranslation } from 'react-i18next';
import { UseFormReturn } from 'react-hook-form';
import type { PropertyFormData } from './PropertyFormStep1Basic';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';

const CITIES = ['6th of October', 'Alexandria', 'Cairo', 'Downtown', 'El Gouna', 'Giza', 'Maadi', 'Nasr City', 'New Cairo', 'North Coast', 'Sheikh Zayed', 'Smart Village'];
const AVAILABLE_FEATURES = [
  'Parking',
  'Security',
  'Balcony', 
  'Elevator', 
  'AirConditioning', 
  'Gym'
];

export const PropertyFormStep2Specs: React.FC<{
  form: UseFormReturn<PropertyFormData>;
}> = ({ form }) => {
  const { t } = useTranslation();
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const currentFeatures = watch('features') || [];

  const toggleFeature = (feature: string) => {
    if (currentFeatures.includes(feature)) {
      setValue('features', currentFeatures.filter((f) => f !== feature));
    } else {
      setValue('features', [...currentFeatures, feature]);
    }
  };

  return (
    <div className="space-y-5">
      {/* Area in m2 (Binding Decision 6) & Bedrooms & Bathrooms */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label={`${t('property.area')} (m²)`}
          type="number"
          placeholder="e.g. 210"
          required
          error={errors.areaSqm?.message}
          {...register('areaSqm', { valueAsNumber: true })}
        />
        <Input
          label={t('property.bedrooms')}
          type="number"
          placeholder="e.g. 3"
          required
          error={errors.bedrooms?.message}
          {...register('bedrooms', { valueAsNumber: true })}
        />
        <Input
          label={t('property.bathrooms')}
          type="number"
          placeholder="e.g. 2"
          required
          error={errors.bathrooms?.message}
          {...register('bathrooms', { valueAsNumber: true })}
        />
      </div>

      {/* City & Address */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label={t('property.cityGovernorate')}
          options={CITIES.map((c) => ({ label: c, value: c }))}
          error={errors.city?.message}
          {...register('city')}
        />
        <Input
          label={t('property.address')}
          placeholder="e.g. Street 90 South, Palm Hills"
          required
          error={errors.address?.message}
          {...register('address')}
        />
      </div>

      {/* Optional Coordinates (Latitude & Longitude) */}
      <div className="p-3.5 bg-slate-50 border border-line rounded-xl space-y-2">
        <span className="text-xs font-bold text-text-primary block">
          {t('property.coordinatesOptional')}
        </span>
        <div className="grid grid-cols-2 gap-3">
          <Input
            placeholder={t('property.latitudePlaceholder')}
            type="number"
            step="any"
            {...register('latitude', { valueAsNumber: true })}
          />
          <Input
            placeholder={t('property.longitudePlaceholder')}
            type="number"
            step="any"
            {...register('longitude', { valueAsNumber: true })}
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-text-primary">
          {t('property.description')}
        </label>
        <textarea
          rows={3}
          placeholder={t('property.descriptionPlaceholder')}
          className="w-full px-3.5 py-2.5 rounded-[10px] border border-line bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          {...register('description')}
        />
      </div>

      {/* Features & Amenities Multi-select */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-text-primary">
          {t('property.features')}
        </label>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_FEATURES.map((feat) => {
            const isSelected = currentFeatures.includes(feat);
            return (
              <button
                key={feat}
                type="button"
                onClick={() => toggleFeature(feat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  isSelected
                    ? 'border-primary bg-primary text-white shadow-xs'
                    : 'border-line bg-surface text-text-secondary hover:border-slate-300'
                }`}
              >
                {t('features.' + feat, feat)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
