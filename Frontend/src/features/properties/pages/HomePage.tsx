
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  ArrowRight,
  Building2,
  MapPin,
  Sparkles,
  Home,
} from 'lucide-react';

import type { ListingType, PropertyType } from '@/shared/api/types';
import { LISTING_TYPES, PROPERTY_TYPES, isPropertyType } from '@/shared/api/enumValues';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { Skeleton } from '@/shared/ui/Skeleton';
import { PropertyCard } from '../components/PropertyCard';
import { HomeWhyUs } from '../components/HomeWhyUs';
import { useCities, useFeaturedProperties } from '../hooks/useProperties';

export const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const { data: featuredProperties, isLoading } =
    useFeaturedProperties(3);
  const { data: cities = [] } = useCities();

  const [listingType, setListingType] = useState<ListingType | undefined>(
    undefined
  );

  const [city, setCity] = useState<string>('All');
  const [propertyType, setPropertyType] = useState<PropertyType | ''>('');

  const isRTL =
    i18n.dir() === 'rtl' ||
    i18n.language?.startsWith('ar');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    const params = new URLSearchParams();

    if (listingType) params.set('ListingType', listingType);
    if (city && city !== 'All') params.set('City', city);
    if (propertyType) params.set('PropertyType', propertyType);

    navigate(`/properties?${params.toString()}`);
  };

  return (
    <main
      dir={isRTL ? 'rtl' : 'ltr'}
      className="space-y-20 overflow-hidden pb-16 sm:space-y-24"
    >
      {/* Hero Section */}
      <section className="relative px-4 pt-5 sm:px-6 lg:pt-8">

        <div className="relative mx-auto min-h-[580px] max-w-[1400px] overflow-hidden rounded-[2rem] bg-[#142D4E] shadow-2xl shadow-blue-950/10 lg:min-h-[650px]">

          {/* Background Image */}
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=90"
            alt="Beautiful modern property"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Image Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1D35]/95 via-[#142D4E]/75 to-[#142D4E]/20 rtl:bg-gradient-to-l" />

          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D35]/50 via-transparent to-transparent" />

          {/* Hero Content */}
          <div className="relative flex min-h-[580px] flex-col justify-center px-5 py-16 sm:px-10 lg:min-h-[650px] lg:px-16 xl:px-20">

            <div className="max-w-3xl">

              {/* Badge */}
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
                <Sparkles size={15} className="text-blue-300" />
                <span>{t('home.feature1Title')}</span>
              </div>

              {/* Main Heading */}
              <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.5] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {t('home.heroTitle')}
              </h1>

              {/* Subtitle */}
              <p className="mt-6 max-w-xl text-sm leading-8 text-white/80 sm:text-base lg:text-lg">
                {t('home.heroSubtitle')}
              </p>

              {/* Small Highlights */}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-white/80 sm:text-sm">
                <div className="flex items-center gap-2">
                  <Building2 size={17} className="text-blue-300" />
                  <span>
                    {isRTL ? 'عقارات متنوعة' : 'Different properties'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <MapPin size={17} className="text-blue-300" />
                  <span>
                    {isRTL ? 'مواقع متعددة' : 'Multiple locations'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Home size={17} className="text-blue-300" />
                  <span>
                    {isRTL ? 'ابحث عن مكانك' : 'Find your place'}
                  </span>
                </div>
              </div>
            </div>

            {/* Search Box */}
            <div className="mt-10 w-full max-w-4xl">

              <form
                onSubmit={handleSearch}
                className="rounded-2xl border border-white/30 bg-white p-4 shadow-2xl shadow-black/20 sm:p-6"
              >

                {/* Search Header */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#142D4E]">
                      {isRTL ? 'ابحث عن عقارك' : 'Find your property'}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {isRTL
                        ? 'اختر التفاصيل المناسبة للعثور على عقارك'
                        : 'Choose your preferences to find the right property'}
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Search size={20} />
                  </div>
                </div>

                {/* Listing Type Tabs */}
                <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">

                  <button
                    type="button"
                    onClick={() => setListingType(undefined)}
                    className={`rounded-xl px-5 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                      !listingType
                        ? 'bg-[#142D4E] text-white shadow-md shadow-blue-950/20'
                        : 'bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {t('home.searchTabAll')}
                  </button>

                  <button
                    type="button"
                    onClick={() => setListingType(LISTING_TYPES[0])}
                    className={`rounded-xl px-5 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                      listingType === LISTING_TYPES[0]
                        ? 'bg-[#142D4E] text-white shadow-md shadow-blue-950/20'
                        : 'bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {t('home.searchTabBuy')}
                  </button>

                  <button
                    type="button"
                    onClick={() => setListingType(LISTING_TYPES[1])}
                    className={`rounded-xl px-5 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                      listingType === LISTING_TYPES[1]
                        ? 'bg-[#142D4E] text-white shadow-md shadow-blue-950/20'
                        : 'bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {t('home.searchTabRent')}
                  </button>
                </div>

                {/* Search Fields */}
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12">

                  {/* City */}
                  <div className="sm:col-span-5">
                    <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                      <MapPin size={14} className="text-blue-600" />
                      {isRTL ? 'المدينة' : 'Location'}
                    </label>

                    <Select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      options={[
                        { label: t('property.allCities'), value: 'All' },
                        ...cities.map((cityOption) => ({
                          label: isRTL ? cityOption.arabicName : cityOption.englishName,
                          value: cityOption.value,
                        })),
                      ]}
                    />
                  </div>

                  {/* Property Type */}
                  <div className="sm:col-span-4">
                    <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                      <Building2 size={14} className="text-blue-600" />
                      {isRTL ? 'نوع العقار' : 'Property Type'}
                    </label>

                    <Select
                      value={propertyType}
                      onChange={(e) => setPropertyType(isPropertyType(e.target.value) ? e.target.value : '')}
                      options={[
                        {
                          label: t('property.allTypes'),
                          value: '',
                        },
                        ...PROPERTY_TYPES.map((pt) => ({
                          label: t(`property.${pt.toLowerCase()}`),
                          value: pt,
                        })),
                      ]}
                    />
                  </div>

                  {/* Search Button */}
                  <div className="sm:col-span-3">
                    <Button
                      type="submit"
                      block
                      variant="primary"
                      className="!h-11 !rounded-xl !bg-blue-600 font-bold shadow-lg shadow-blue-600/20 transition-all hover:!bg-blue-700"
                      leftIcon={<Search className="h-4 w-4" />}
                    >
                      {t('home.searchButton')}
                    </Button>
                  </div>

                </div>
              </form>
            </div>
          </div>

          {/* Decorative Bottom Shape */}
          <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-400 via-indigo-400 to-transparent" />
        </div>
      </section>

      {/* Featured Properties */}
      <section className="mx-auto max-w-6xl space-y-7 px-4 sm:px-6">

        {/* Section Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
              <Sparkles size={14} />
              {isRTL ? 'اختيارات مميزة' : 'HANDPICKED FOR YOU'}
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-[#142D4E] sm:text-3xl">
              {t('home.featuredTitle')}
            </h2>

            <p className="mt-2 text-sm leading-7 text-slate-500">
              {t('home.featuredSubtitle')}
            </p>
          </div>

          <Link
            to="/properties"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-blue-100 bg-white px-4 py-2.5 text-sm font-bold text-blue-700 shadow-sm transition-all hover:border-blue-200 hover:bg-blue-50"
          >
            <span>{t('home.viewAll')}</span>

            <ArrowRight
              className={`h-4 w-4 transition-transform duration-200 ${
                isRTL ? 'rotate-180' : ''
              }`}
            />
          </Link>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="space-y-4 overflow-hidden rounded-3xl border border-slate-100 bg-white p-4 shadow-sm"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
                <div className="space-y-3 px-1">
                  <Skeleton className="h-5 w-1/3 rounded" />
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                  <div className="flex justify-between pt-2">
                    <Skeleton className="h-5 w-1/3 rounded" />
                    <Skeleton className="h-5 w-1/4 rounded" />
                  </div>
                </div>
              </div>
            ))
          ) : (
            featuredProperties?.map((property) => (
              <PropertyCard
                key={property.publicId}
                property={property}
              />
            ))
          )}

        </div>

        {/* Empty State */}
        {!isLoading && (!featuredProperties || featuredProperties.length === 0) && (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Building2 size={26} />
            </div>

            <p className="font-bold text-[#142D4E]">
              {isRTL
                ? 'لا توجد عقارات مميزة لعرضها حاليًا'
                : 'No featured properties available right now'}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              {isRTL
                ? 'يمكنك استكشاف جميع العقارات المتاحة'
                : 'You can explore all available properties'}
            </p>

            <Link
              to="/properties"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800"
            >
              {t('home.viewAll')}
              <ArrowRight
                size={16}
                className={isRTL ? 'rotate-180' : ''}
              />
            </Link>
          </div>
        )}
      </section>

      {/* Why Choose Makanak */}
      <HomeWhyUs />

      {/* Call To Action */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#142D4E] px-6 py-12 text-center shadow-xl shadow-blue-950/10 sm:px-12 sm:py-16">

          {/* Background Decoration */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full border-[40px] border-white/5" />

          <div className="relative mx-auto max-w-2xl">

            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-blue-200 backdrop-blur-md">
              <Building2 size={27} />
            </div>

            <h2 className="text-2xl font-extrabold leading-relaxed text-white sm:text-3xl lg:text-4xl">
              {t('home.ctaTitle')}
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-8 text-blue-100/80 sm:text-base">
              {t('home.ctaSubtitle')}
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">

              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/properties')}
                className="!min-w-[180px] !rounded-xl !font-bold shadow-lg transition-all hover:-translate-y-1"
              >
                {t('home.ctaBrowse')}
              </Button>

              <Button
                variant="primary"
                size="lg"
                className="!min-w-[180px] !rounded-xl !border-white/20 !bg-white/10 !font-bold text-white shadow-lg backdrop-blur-md transition-all hover:-translate-y-1 hover:!bg-white/20"
                onClick={() => navigate('/register')}
              >
                {t('home.ctaListProperty')}
              </Button>

            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
