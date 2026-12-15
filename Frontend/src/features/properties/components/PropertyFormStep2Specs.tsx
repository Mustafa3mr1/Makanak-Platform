
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UseFormReturn } from 'react-hook-form';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import {
  Ruler,
  MapPin,
  Navigation,
  FileText,
  Sparkles,
  Trees,
  Waves,
  PanelsTopLeft,
  Building2,
  ShieldCheck,
  CarFront,
  Snowflake,
  UserRound,
  PawPrint,
  Check,
  Trash2,
  MousePointerClick,
  Dumbbell,
} from 'lucide-react';

import type { PropertyFormData } from './PropertyFormStep1Basic';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { useCities } from '../hooks/useProperties';
import { resolveCityOption } from '../utils/cityNames';

const OTHER_CITY = '__other_city__';

const AVAILABLE_FEATURES = [
  'Parking',
  'Security',
  'Balcony', 
  'Elevator', 
  'AirConditioning', 
  'Gym'
];

const FEATURE_ICONS: Record<string, React.ReactNode> = {
  Parking: <CarFront size={17} />,
  Security: <ShieldCheck size={17} />,
  AirConditioning: <Snowflake size={17} />,
  Gym: <Dumbbell size={17} />,
  'Private Garden': <Trees size={17} />,
  'Swimming Pool': <Waves size={17} />,
  Balcony: <PanelsTopLeft size={17} />,
  Elevator: <Building2 size={17} />,
  'Smart Home': <Sparkles size={17} />,
  'Security 24/7': <ShieldCheck size={17} />,
  'Covered Parking': <CarFront size={17} />,
  'Central AC': <Snowflake size={17} />,
  'Maid Room': <UserRound size={17} />,
  'Pet Friendly': <PawPrint size={17} />,
};

const LOCATION_MARKER_ICON = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 28px;
      height: 28px;
      background: #2563eb;
      border: 4px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 3px 12px rgba(0,0,0,.3);
    "></div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

type LocationPickerMapProps = {
  latitude?: number;
  longitude?: number;
  onLocationSelect: (latitude: number, longitude: number) => void;
};

const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  onLocationSelect,
}) => {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  const placeMarker = (lat: number, lng: number) => {
    const map = mapRef.current;
    if (!map) return;

    if (!markerRef.current) {
      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: LOCATION_MARKER_ICON,
      }).addTo(map);

      marker.on('dragend', () => {
        const position = marker.getLatLng();
        onLocationSelectRef.current(position.lat, position.lng);
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }
  };

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const hasInitialLocation =
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude);

    const initialCenter: L.LatLngExpression = hasInitialLocation
      ? [latitude!, longitude!]
      : [26.8206, 30.8025];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: hasInitialLocation ? 15 : 6,
      scrollWheelZoom: false,
    });

    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const handleMapClick = (event: L.LeafletMouseEvent) => {
      const { lat, lng } = event.latlng;

      placeMarker(lat, lng);
      onLocationSelectRef.current(lat, lng);
    };

    map.on('click', handleMapClick);

    return () => {
      map.off('click', handleMapClick);
      map.remove();

      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Update marker when coordinates change manually or from the form
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const hasLocation =
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude);

    if (hasLocation) {
      placeMarker(latitude!, longitude!);
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [latitude, longitude]);

  return (
    <div className="relative z-0 isolate overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin size={17} className="text-blue-600" />
          <span className="text-sm font-bold text-slate-700">
            {isRTL ? 'اختر موقع العقار' : 'Choose property location'}
          </span>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600">
          OpenStreetMap
        </span>
      </div>

      <div
        ref={mapContainerRef}
        className="h-[320px] w-full bg-slate-100"
        aria-label="Property location map"
      />

      <div className="flex items-start gap-2 bg-blue-50/70 p-3">
        <MousePointerClick
          size={17}
          className="mt-0.5 shrink-0 text-blue-600"
        />
        <p className="text-xs leading-relaxed text-slate-600">
          {isRTL
            ? 'اضغط على الخريطة لتحديد موقع العقار، أو اسحب العلامة الزرقاء لتعديل الموقع. يمكنك أيضًا إدخال الإحداثيات يدويًا بالأسفل.'
            : 'Click on the map to pin the property location, or drag the blue marker to adjust it. You can also enter coordinates manually below.'}
        </p>
      </div>
    </div>
  );
};

export const PropertyFormStep2Specs: React.FC<{
  form: UseFormReturn<PropertyFormData>;
}> = ({ form }) => {
  const { t, i18n } = useTranslation();
  const { data: cities = [] } = useCities();

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const isRTL = i18n.dir() === 'rtl';
  const [otherCitySelected, setOtherCitySelected] = useState(false);

  const currentFeatures = watch('features') || [];
  const currentCity = watch('city') || '';
  const resolvedCity = resolveCityOption(currentCity, cities);
  const isOtherCity = otherCitySelected || (currentCity.length > 0 && !resolvedCity);
  const latitude = watch('latitude');
  const longitude = watch('longitude');

  const hasCoordinates =
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude);

  const handleLocationSelect = (lat: number, lng: number) => {
    setValue('latitude', lat, {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('longitude', lng, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const clearCoordinates = () => {
    setValue('latitude', undefined, {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('longitude', undefined, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const toggleFeature = (feature: string) => {
    const updatedFeatures = currentFeatures.includes(feature)
      ? currentFeatures.filter((f) => f !== feature)
      : [...currentFeatures, feature];

    setValue('features', updatedFeatures, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-7">
      {/* Section Heading */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Building2 size={23} />
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-slate-800">
            {isRTL ? 'الموقع والمواصفات' : 'Location & Specifications'}
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {isRTL
              ? 'أضف تفاصيل العقار وموقعه والمميزات المتاحة فيه.'
              : 'Add property details, location, and available amenities.'}
          </p>
        </div>
      </div>

      {/* Property Measurements */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Ruler size={18} className="text-blue-600" />
          <h4 className="text-sm font-extrabold text-slate-700">
            {isRTL ? 'مساحة العقار والغرف' : 'Property Measurements'}
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-blue-200">
            <Input
              label={`${t('property.area')} (m²)`}
              type="number"
              placeholder="e.g. 210"
              required
              error={errors.areaSqm?.message}
              {...register('areaSqm', { valueAsNumber: true })}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-blue-200">
            <Input
              label={t('property.bedrooms')}
              type="number"
              placeholder="e.g. 3"
              required
              error={errors.bedrooms?.message}
              {...register('bedrooms', { valueAsNumber: true })}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-blue-200">
            <Input
              label={t('property.bathrooms')}
              type="number"
              placeholder="e.g. 2"
              required
              error={errors.bathrooms?.message}
              {...register('bathrooms', { valueAsNumber: true })}
            />
          </div>
        </div>
      </section>

      {/* Location */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <MapPin size={19} className="text-blue-600" />

          <h4 className="text-sm font-extrabold text-slate-800">
            {isRTL ? 'موقع العقار' : 'Property Location'}
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label={t('property.cityGovernorate')}
            placeholder={t('property.selectCity')}
            value={isOtherCity ? OTHER_CITY : resolvedCity?.value ?? ''}
            onChange={(event) => {
              if (event.target.value === OTHER_CITY) {
                setOtherCitySelected(true);
                setValue('city', '', { shouldDirty: true, shouldValidate: true });
              } else {
                setOtherCitySelected(false);
                setValue('city', event.target.value, { shouldDirty: true, shouldValidate: true });
              }
            }}
            options={[
              ...cities.map((city) => ({
                label: isRTL ? city.arabicName : city.englishName,
                value: city.value,
              })),
              { label: t('property.otherCity'), value: OTHER_CITY },
            ]}
            error={errors.city?.message}
          />

          {isOtherCity && (
            <Input
              label={t('property.otherCity')}
              placeholder={t('property.enterCity')}
              value={currentCity}
              onChange={(event) => setValue('city', event.target.value, { shouldDirty: true, shouldValidate: true })}
              onBlur={(event) => {
                const knownCity = resolveCityOption(event.target.value, cities);
                if (knownCity) {
                  setOtherCitySelected(false);
                  setValue('city', knownCity.value, { shouldDirty: true, shouldValidate: true });
                }
              }}
              error={errors.city?.message}
            />
          )}

          <Input
            label={t('property.address')}
            placeholder="e.g. Street 90 South, Palm Hills"
            required
            error={errors.address?.message}
            {...register('address')}
          />
        </div>

        {/* Interactive Map */}
        <div className="space-y-3">
          <div>
            <p className="text-sm font-bold text-slate-700">
              {isRTL ? 'حدد موقع العقار على الخريطة' : 'Pin Property on Map'}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {isRTL
                ? 'اختيار الموقع من الخريطة سيملأ الإحداثيات تلقائيًا.'
                : 'Selecting a location on the map fills in the coordinates automatically.'}
            </p>
          </div>

          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            onLocationSelect={handleLocationSelect}
          />
        </div>

        {/* Coordinates */}
        <div className="rounded-xl border border-blue-100 bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Navigation size={17} className="text-blue-600" />

              <div>
                <p className="text-xs font-bold text-slate-700">
                  {t('property.coordinatesOptional')}
                </p>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  {isRTL
                    ? 'اختياري - يمكنك تحديدها من الخريطة أو إدخالها يدويًا.'
                    : 'Optional - select them on the map or enter them manually.'}
                </p>
              </div>
            </div>

            {hasCoordinates && (
              <button
                type="button"
                onClick={clearCoordinates}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-500 transition-colors hover:bg-red-50"
              >
                <Trash2 size={14} />
                {isRTL ? 'مسح الموقع' : 'Clear location'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={isRTL ? 'خط العرض (Latitude)' : 'Latitude'}
              placeholder={t('property.latitudePlaceholder')}
              type="number"
              step="any"
              {...register('latitude', {
                setValueAs: (value) =>
                  value === '' || value == null ? undefined : Number(value),
              })}
            />

            <Input
              label={isRTL ? 'خط الطول (Longitude)' : 'Longitude'}
              placeholder={t('property.longitudePlaceholder')}
              type="number"
              step="any"
              {...register('longitude', {
                setValueAs: (value) =>
                  value === '' || value == null ? undefined : Number(value),
              })}
            />
          </div>

          {hasCoordinates && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700">
              <span>
                Latitude: {latitude!.toFixed(6)}
              </span>
              <span>
                Longitude: {longitude!.toFixed(6)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Description */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-blue-600" />

          <label
            htmlFor="property-description"
            className="text-sm font-extrabold text-slate-700"
          >
            {t('property.description')}
          </label>
        </div>

        <textarea
          id="property-description"
          rows={4}
          placeholder={t('property.descriptionPlaceholder')}
          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          {...register('description')}
        />
      </section>

      {/* Features & Amenities */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={19} className="text-blue-600" />

            <h4 className="text-sm font-extrabold text-slate-800">
              {t('property.features')}
            </h4>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
            {currentFeatures.length} / {AVAILABLE_FEATURES.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {AVAILABLE_FEATURES.map((feature) => {
            const isSelected = currentFeatures.includes(feature);

            return (
              <button
                key={feature}
                type="button"
                onClick={() => toggleFeature(feature)}
                aria-pressed={isSelected}
                className={`flex min-h-[54px] items-center gap-3 rounded-xl border p-3 text-start transition-all duration-200 ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {FEATURE_ICONS[feature]}
                </span>

                <span className="flex-1 text-xs font-bold sm:text-sm">
                  {feature}
                </span>

                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white text-transparent'
                  }`}
                >
                  <Check size={13} strokeWidth={3} />
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          {isRTL
            ? 'اختر كل المميزات المتوفرة في العقار. يمكنك اختيار أكثر من ميزة.'
            : 'Select all amenities available in this property. You can choose multiple options.'}
        </p>
      </section>
    </div>
  );
};
