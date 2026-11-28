import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, LayoutGrid, Map as MapIcon, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Pagination } from '@/shared/ui/Pagination';
import { Button } from '@/shared/ui/Button';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyFilters } from '../components/PropertyFilters';
import { PropertyMap } from '../components/PropertyMap';
import { useProperties } from '../hooks/useProperties';
import { usePropertyFilters } from '../hooks/usePropertyFilters';

export const PropertiesListPage: React.FC = () => {
  const { t } = useTranslation();
  const { filters, setFilters, resetFilters } = usePropertyFilters();
  const { data, isLoading, isError, refetch } = useProperties(filters);

  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  const items = data?.items || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;
  const currentPage = filters.Page || 1;

  // Find first property with coordinates for map view
  const pinnedProperty = items.find((p) => (p as { latitude?: number }).latitude != null);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Filters Bar */}
      <PropertyFilters filters={filters} onChange={setFilters} onReset={resetFilters} />

      {/* Results Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            {totalCount === 1
              ? t('property.onePropertyCount')
              : t('property.propertiesCount', { count: totalCount })}
          </h1>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'grid'
                ? 'bg-white text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t('property.gridView')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'map'
                ? 'bg-white text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{t('property.mapView')}</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {isError && (
        <div className="p-8 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <AlertTriangle className="w-10 h-10 text-error mx-auto" />
          <h3 className="text-base font-bold text-text-primary">{t('common.errorOccurred')}</h3>
          <Button variant="primary" size="sm" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      {/* Loading Skeleton Grid */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 bg-surface border border-line rounded-card space-y-3">
              <Skeleton className="w-full aspect-[16/10] rounded-xl" />
              <Skeleton className="w-2/5 h-5 rounded" />
              <Skeleton className="w-4/5 h-4 rounded" />
              <Skeleton className="w-3/5 h-3 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={MapPin}
          title={t('property.noPropertiesFound')}
          description={t('property.noPropertiesFoundDesc')}
          actionLabel={t('property.clearFilters')}
          onAction={resetFilters}
        />
      )}

      {/* Results Content */}
      {!isLoading && !isError && items.length > 0 && (
        <>
          {viewMode === 'map' ? (
            /* Map View */
            <div className="space-y-6">
              <PropertyMap
                latitude={(pinnedProperty as { latitude?: number })?.latitude || 30.0444}
                longitude={(pinnedProperty as { longitude?: number })?.longitude || 31.2357}
                title={pinnedProperty?.title || 'Properties in Egypt'}
                address={pinnedProperty?.city || 'Cairo, Egypt'}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((property) => (
                  <PropertyCard key={property.publicId} property={property} />
                ))}
              </div>
            </div>
          ) : (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((property) => (
                <PropertyCard key={property.publicId} property={property} />
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="pt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setFilters({ ...filters, Page: page })}
            />
          </div>
        </>
      )}
    </div>
  );
};
