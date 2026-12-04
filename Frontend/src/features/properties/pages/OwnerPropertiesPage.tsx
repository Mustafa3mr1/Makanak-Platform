import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PlusCircle, Edit3, Eye, Trash2, Bed, Bath, Maximize2, MapPin } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Modal } from '@/shared/ui/Modal';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp, formatArea } from '@/shared/lib/formatters';
import { useMyProperties, useDeleteProperty } from '@/features/properties/hooks/useProperties';
import { getPropertyStatusBadge, getListingTypeBadge } from '@/features/properties/utils';
import { getImageUrl } from '@/shared/api/env';

const FALLBACK_IMAGE = 'https://placehold.co/800x600?text=Property';

export const OwnerPropertiesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { data: propertiesPage, isLoading, isError, refetch } = useMyProperties();
  const properties = propertiesPage?.items ?? [];
  const deleteMutation = useDeleteProperty();
  const { success: showSuccess, error: showError } = useToast();

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteMutation.mutateAsync(deleteTargetId);
      showSuccess(t('common.success'), t('property.deleteSuccess'));
      setDeleteTargetId(null);
    } catch (err: unknown) {
      const apiErr = err as { detail?: string };
      showError(apiErr?.detail || t('common.errorOccurred'));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary">{t('nav.myProperties')}</h1>
          <p className="text-xs text-text-secondary mt-1">
            {t('property.ownerSubtitle')}
          </p>
        </div>
        <Link to="/owner/properties/new">
          <Button variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
            {t('nav.addProperty')}
          </Button>
        </Link>
      </div>

      {/* Error State */}
      {isError && (
        <div className="p-8 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <p className="text-sm font-bold text-text-primary">{t('common.errorOccurred')}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-4 bg-surface border border-line rounded-card space-y-3">
              <Skeleton className="w-full aspect-[16/10] rounded-xl" />
              <Skeleton className="w-1/3 h-5 rounded" />
              <Skeleton className="w-3/4 h-4 rounded" />
              <Skeleton className="w-1/2 h-3 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && properties.length === 0 && (
        <EmptyState
          title={t('property.noOwnerPropertiesTitle')}
          description={t('property.noOwnerPropertiesDesc')}
          actionLabel={t('nav.addProperty')}
          onAction={() => (window.location.href = '/owner/properties/new')}
        />
      )}

      {/* Properties Grid */}
      {!isLoading && properties.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((prop) => {
            const statusBadge = getPropertyStatusBadge(prop.status, prop.listingType, t);
            const listingBadge = getListingTypeBadge(prop.listingType, t);

            return (
              <Card key={prop.publicId} className="p-0 overflow-hidden border border-line flex flex-col justify-between">
                <div>
                  {/* Thumbnail & Badges */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={getImageUrl(prop.primaryImageUrl) || FALLBACK_IMAGE}
                      alt={prop.title || 'Property'}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                      <Badge variant={listingBadge.variant} size="sm">
                        {listingBadge.label}
                      </Badge>
                      <Badge variant={statusBadge.variant} size="sm">
                        {statusBadge.label}
                      </Badge>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2">
                    <div className="text-lg font-bold text-primary">
                      {formatEgp(prop.price, i18n.language)}
                    </div>
                    <h3 className="text-sm font-bold text-text-primary line-clamp-1">{prop.title}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      <span className="truncate">{prop.city}</span>
                    </div>

                    <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Bed className="w-3.5 h-3.5" /> {prop.bedrooms ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bath className="w-3.5 h-3.5" /> {prop.bathrooms ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Maximize2 className="w-3.5 h-3.5" /> {formatArea(prop.areaSqm)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-3 bg-slate-50 border-t border-line flex items-center justify-between gap-2">
                  <Link to={`/properties/${prop.publicId}`}>
                    <Button variant="secondary" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                      {t('common.view')}
                    </Button>
                  </Link>

                  <div className="flex items-center gap-2">
                    <Link to={`/owner/properties/${prop.publicId}/edit`}>
                      <Button variant="secondary" size="sm" leftIcon={<Edit3 className="w-3.5 h-3.5" />}>
                        {t('common.edit')}
                      </Button>
                    </Link>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTargetId(prop.publicId || null)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteTargetId !== null}
        onClose={() => setDeleteTargetId(null)}
        title={t('property.deleteProperty')}
      >
        <div className="py-4 space-y-4">
          <p className="text-sm text-text-secondary leading-relaxed">
            {t('property.confirmDelete')}
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteTargetId(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              isLoading={deleteMutation.isPending}
              onClick={handleDelete}
            >
              {t('property.deleteProperty')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
