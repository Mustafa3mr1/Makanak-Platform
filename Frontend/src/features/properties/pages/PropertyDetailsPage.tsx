import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, MapPin, AlertTriangle, ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { PropertyGallery } from '../components/PropertyGallery';
import { PropertySpecs } from '../components/PropertySpecs';
import { PropertyMap } from '../components/PropertyMap';
import { PropertyActionCard } from '../components/PropertyActionCard';
import { SubmitOfferModal } from '@/features/offers/components/SubmitOfferModal';
import { useActiveOfferForProperty } from '@/features/offers/hooks/useOffers';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useProperty } from '../hooks/useProperties';
import { getPropertyStatusBadge, getListingTypeBadge } from '../utils';

export const PropertyDetailsPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuthStore();
  const { data: property, isLoading, isError, error, refetch } = useProperty(publicId);
  const { data: activeOffer } = useActiveOfferForProperty(
    publicId,
    isAuthenticated && user?.userType === 'Seeker'
  );

  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);

  const statusBadge = getPropertyStatusBadge(property?.status, property?.listingType, t);
  const listingBadge = getListingTypeBadge(property?.listingType, t);

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="w-1/4 h-5 rounded" />
        <Skeleton className="w-1/2 h-8 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="w-full aspect-[16/10] rounded-2xl" />
            <Skeleton className="w-full h-32 rounded-xl" />
          </div>
          <Skeleton className="w-full h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const isNotFound =
    !publicId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(publicId) ||
    (error as { status?: number; response?: { status?: number } } | null)?.status === 404 ||
    (error as { response?: { status?: number } } | null)?.response?.status === 404;

  if (isError || !property) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center space-y-4">
        {isNotFound ? (
          <>
            <p className="text-5xl font-black text-slate-300">404</p>
            <h2 className="text-xl font-bold text-text-primary">{t('property.notFoundTitle')}</h2>
            <p className="text-sm text-text-secondary">{t('property.notFoundDesc')}</p>
            <div className="flex justify-center pt-2">
              <Link to="/properties">
                <Button variant="primary" leftIcon={<ArrowLeft className="w-4 h-4 rtl-mirror" />}>
                  {t('property.backToProperties')}
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <AlertTriangle className="w-12 h-12 text-error mx-auto" />
            <h2 className="text-xl font-bold text-text-primary">{t('common.errorOccurred')}</h2>
            <div className="flex justify-center gap-3">
              <Link to="/properties">
                <Button variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4 rtl-mirror" />}>
                  {t('property.backToProperties')}
                </Button>
              </Link>
              <Button variant="primary" onClick={() => refetch()}>
                {t('common.retry')}
              </Button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-text-secondary">
        <Link to="/" className="hover:text-primary transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-text-muted" />
        <Link to="/properties" className="hover:text-primary transition-colors">
          {t('nav.properties')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-text-muted" />
        <span className="text-text-primary font-medium truncate max-w-xs">{property.title}</span>
      </nav>

      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={listingBadge.variant} size="md">
              {listingBadge.label}
            </Badge>
            <Badge variant={statusBadge.variant} size="md">
              {statusBadge.label}
            </Badge>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-text-primary">{property.title}</h1>
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <MapPin className="w-4 h-4 text-text-muted shrink-0" />
            <span>{property.address || property.city}</span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Main Content (2) & Action Sidebar (1) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Gallery */}
          <PropertyGallery
            primaryImageUrl={property.primaryImageUrl}
            images={property.images}
            title={property.title || 'Property'}
          />

          {/* Key Details / Specs Grid */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-text-primary">{t('property.keyDetails')}</h2>
            <PropertySpecs property={property} />
          </div>

          {/* Description */}
          {property.description && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-text-primary">{t('property.description')}</h2>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line bg-surface p-5 rounded-2xl border border-line">
                {property.description}
              </p>
            </div>
          )}

          {/* Features / Amenities */}
          {property.features && property.features.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-text-primary">{t('property.features')}</h2>
              <div className="flex flex-wrap gap-2">
                {property.features.map((feat, idx) => (
                  <span
                    key={idx}
                    className="px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-text-primary border border-line"
                  >
                    {t('features.' + feat, feat)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Map Location Section (Conditional per Binding Decision 7) */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-text-primary">{t('property.locationMap')}</h2>
            <PropertyMap
              latitude={property.latitude}
              longitude={property.longitude}
              title={property.title || ''}
              address={property.address || property.city || ''}
              price={property.price}
            />
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-1">
          <PropertyActionCard
            property={property}
            activeOffer={activeOffer}
            onOpenOfferModal={() => setIsOfferModalOpen(true)}
          />
        </div>
      </div>

      {/* Offer Modal */}
      <SubmitOfferModal
        isOpen={isOfferModalOpen}
        onClose={() => setIsOfferModalOpen(false)}
        property={property}
        activeOffer={activeOffer}
      />
    </div>
  );
};
