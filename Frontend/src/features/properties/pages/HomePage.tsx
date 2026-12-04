import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Scale, ArrowRight } from 'lucide-react';
import type { ListingType, PropertyType } from '@/shared/api/types';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { Skeleton } from '@/shared/ui/Skeleton';
import { PropertyCard } from '../components/PropertyCard';
import { HomeWhyUs } from '../components/HomeWhyUs';
import { useFeaturedProperties } from '../hooks/useProperties';

const CITIES = ['All', '6th of October', 'Alexandria', 'Cairo', 'Downtown', 'El Gouna', 'Giza', 'Maadi', 'Nasr City', 'New Cairo', 'North Coast', 'Sheikh Zayed', 'Smart Village'];
const TYPES: PropertyType[] = ['Apartment', 'Villa', 'Duplex', 'Townhouse', 'Office'];

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: featuredProperties, isLoading } = useFeaturedProperties(3);

  const [listingType, setListingType] = useState<ListingType | undefined>(undefined);
  const [city, setCity] = useState<string>('All');
  const [propertyType, setPropertyType] = useState<string>('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (listingType) params.set('ListingType', listingType);
    if (city && city !== 'All') params.set('City', city);
    if (propertyType) params.set('PropertyType', propertyType);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-16 md:py-20 bg-gradient-to-b from-blue-50/60 to-transparent rounded-3xl p-6 md:p-12 border border-line">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary-dark text-xs font-semibold">
            <Scale className="w-3.5 h-3.5" />
            <span>{t('home.feature1Title')}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-text-primary tracking-tight leading-tight">
            {t('home.heroTitle')}
          </h1>
          <p className="text-base md:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            {t('home.heroSubtitle')}
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleSearch}
            className="mt-8 p-4 bg-surface border border-line rounded-2xl shadow-soft space-y-3 text-start"
          >
            {/* Tabs (All / Buy / Rent) */}
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <button
                type="button"
                onClick={() => setListingType(undefined)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  !listingType ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t('home.searchTabAll')}
              </button>
              <button
                type="button"
                onClick={() => setListingType('Sale')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  listingType === 'Sale' ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t('home.searchTabBuy')}
              </button>
              <button
                type="button"
                onClick={() => setListingType('Rent')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  listingType === 'Rent' ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t('home.searchTabRent')}
              </button>
            </div>

            {/* Fields Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5">
                <Select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  options={CITIES.map((c) => ({
                    label: c === 'All' ? t('property.allCities') : c,
                    value: c,
                  }))}
                />
              </div>
              <div className="sm:col-span-4">
                <Select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  options={[
                    { label: t('property.allTypes'), value: '' },
                    ...TYPES.map((pt) => ({
                      label: t(`property.${pt.toLowerCase()}`),
                      value: pt,
                    })),
                  ]}
                />
              </div>
              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  block
                  variant="primary"
                  leftIcon={<Search className="w-4 h-4" />}
                >
                  {t('home.searchButton')}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="max-w-6xl mx-auto px-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-text-primary">{t('home.featuredTitle')}</h2>
            <p className="text-sm text-text-secondary">{t('home.featuredSubtitle')}</p>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="w-4 h-4 rtl-mirror" />
          </Link>
        </div>

        {/* Property Grid or Skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-3 p-4 bg-surface border border-line rounded-card">
                <Skeleton className="w-full aspect-[16/10] rounded-xl" />
                <Skeleton className="w-1/3 h-5 rounded" />
                <Skeleton className="w-3/4 h-4 rounded" />
                <Skeleton className="w-1/2 h-3 rounded" />
              </div>
            ))
          ) : (
            featuredProperties?.map((property) => (
              <PropertyCard key={property.publicId} property={property} />
            ))
          )}
        </div>
      </section>

      {/* Value Proposition */}
      <HomeWhyUs />

      {/* Call to Action Banner */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="rounded-3xl bg-primary text-white p-8 md:p-12 text-center space-y-6 shadow-soft">
          <h2 className="text-2xl md:text-4xl font-extrabold">{t('home.ctaTitle')}</h2>
          <p className="text-sm md:text-base text-blue-100 max-w-xl mx-auto">{t('home.ctaSubtitle')}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/properties')}
            >
              {t('home.ctaBrowse')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              className="bg-primary-dark border-primary-dark hover:bg-slate-900"
              onClick={() => navigate('/register')}
            >
              {t('home.ctaListProperty')}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
