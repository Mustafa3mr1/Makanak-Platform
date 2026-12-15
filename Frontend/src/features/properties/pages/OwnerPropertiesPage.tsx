
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  PlusCircle,
  Edit3,
  Eye,
  Trash2,
  RotateCcw,
  Bed,
  Bath,
  Maximize2,
  MapPin,
  Building2,
} from 'lucide-react';

import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Modal } from '@/shared/ui/Modal';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useToast } from '@/shared/ui/ToastContext';

import { formatEgp, formatArea } from '@/shared/lib/formatters';
import {
  useMyProperties,
  useDeleteProperty,
  useReopenProperty,
} from '@/features/properties/hooks/useProperties';
import {
  getPropertyStatusBadge,
  getListingTypeBadge,
} from '@/features/properties/utils';
import { getImageUrl } from '@/shared/api/env';

const FALLBACK_IMAGE = 'https://placehold.co/800x600?text=Property';

export const OwnerPropertiesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status');
  const listingTypeFilter = searchParams.get('listingType');
  const isRTL = i18n.dir() === 'rtl';

  const {
    data: propertiesPage,
    isLoading,
    isError,
    refetch,
  } = useMyProperties();

  const allProperties = propertiesPage?.items ?? [];
  const properties = allProperties.filter((prop) => {
    if (statusFilter && prop.status !== statusFilter) return false;
    if (listingTypeFilter && prop.listingType !== listingTypeFilter) return false;
    return true;
  });
  const deleteMutation = useDeleteProperty();
  const reopenMutation = useReopenProperty();
  const { success: showSuccess, error: showError } = useToast();

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [reopenTargetId, setReopenTargetId] = useState<string | null>(null);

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

  const handleReopen = async () => {
    if (!reopenTargetId) return;

    try {
      await reopenMutation.mutateAsync(reopenTargetId);
      showSuccess(t('common.success'), t('property.reopenSuccess'));
      setReopenTargetId(null);
    } catch (err: unknown) {
      const apiErr = err as { detail?: string };
      showError(apiErr?.detail || t('common.errorOccurred'));
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Header */}
        <section className="flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Building2 className="h-7 w-7" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#142D4E] sm:text-3xl">
                {t('nav.myProperties')}
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {t('property.ownerSubtitle')}
              </p>
            </div>
          </div>

          <Link to="/owner/properties/new" className="shrink-0">
            <Button
              variant="primary"
              leftIcon={<PlusCircle className="h-4 w-4" />}
            >
              {t('nav.addProperty')}
            </Button>
          </Link>
        </section>

        {(statusFilter || listingTypeFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs font-semibold text-blue-800">
            <span>
              {isRTL ? 'تصفية نشطة:' : 'Active filter:'}{' '}
              {[statusFilter, listingTypeFilter].filter(Boolean).join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="rounded-lg bg-white px-3 py-1 font-bold text-blue-700 shadow-xs hover:bg-blue-100 transition-colors"
            >
              {isRTL ? 'عرض الكل' : 'Clear filter'}
            </button>
          </div>
        )}

        {/* Properties Count */}
        {!isLoading && !isError && properties.length > 0 && (
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base font-bold text-[#142D4E]">
                {t('nav.myProperties')}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {properties.length} {isRTL ? 'عقار' : 'properties'}
              </p>
            </div>

            <div className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-blue-100 bg-white px-3 text-sm font-extrabold text-blue-600 shadow-sm">
              {properties.length}
            </div>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="space-y-3 rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-bold text-slate-800">
              {t('common.errorOccurred')}
            </p>

            <Button
              variant="primary"
              size="sm"
              onClick={() => refetch()}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-sm"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-2xl" />

                <div className="space-y-3 p-3">
                  <Skeleton className="h-6 w-1/3 rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                  <Skeleton className="h-4 w-1/2 rounded-lg" />

                  <div className="flex justify-between pt-3">
                    <Skeleton className="h-8 w-16 rounded-lg" />
                    <Skeleton className="h-8 w-16 rounded-lg" />
                    <Skeleton className="h-8 w-16 rounded-lg" />
                  </div>
                </div>

                <Skeleton className="mt-2 h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && properties.length === 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
            <EmptyState
              title={t('property.noOwnerPropertiesTitle')}
              description={t('property.noOwnerPropertiesDesc')}
              actionLabel={t('nav.addProperty')}
              onAction={() => {
                navigate('/owner/properties/new');
              }}
            />
          </div>
        )}

        {/* Properties Grid */}
        {!isLoading && !isError && properties.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {properties.map((prop) => {
              const statusBadge = getPropertyStatusBadge(
                prop.status,
                prop.listingType,
                t
              );

              const listingBadge = getListingTypeBadge(
                prop.listingType,
                t
              );

              return (
                <Card
                  key={prop.publicId}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
                >
                  <div>
                    {/* Thumbnail */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={getImageUrl(prop.primaryImageUrl) || FALLBACK_IMAGE}
                        alt={prop.title || 'Property'}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />

                      {/* Badges */}
                      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <Badge variant={listingBadge.variant} size="sm">
                          {listingBadge.label}
                        </Badge>

                        <Badge variant={statusBadge.variant} size="sm">
                          {statusBadge.label}
                        </Badge>
                        {prop.isHidden && (
                          <Badge variant="error" size="sm">
                            {t('admin.hidden')}
                          </Badge>
                        )}
                      </div>

                      {/* Location */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 text-xs font-medium text-white">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{prop.city}</span>
                      </div>
                    </div>

                    {/* Property Details */}
                    <div className="space-y-3 p-5">
                      <div>
                        <p className="text-xl font-extrabold tracking-tight text-blue-600">
                          {formatEgp(prop.price, i18n.language)}
                        </p>

                        <h3 className="mt-2 line-clamp-1 text-base font-bold text-[#142D4E] transition-colors group-hover:text-blue-600">
                          {prop.title}
                        </h3>
                      </div>

                      {/* Features */}
                      <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                        <div className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 px-2 py-3 text-slate-500">
                          <Bed className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-bold text-slate-700">
                            {prop.bedrooms ?? 0}
                          </span>
                          <span className="text-[10px]">
                            {isRTL ? 'غرف' : 'Beds'}
                          </span>
                        </div>

                        <div className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 px-2 py-3 text-slate-500">
                          <Bath className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-bold text-slate-700">
                            {prop.bathrooms ?? 0}
                          </span>
                          <span className="text-[10px]">
                            {isRTL ? 'حمامات' : 'Baths'}
                          </span>
                        </div>

                        <div className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 px-2 py-3 text-slate-500">
                          <Maximize2 className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-bold text-slate-700">
                            {formatArea(prop.areaSqm)}
                          </span>
                          <span className="text-[10px]">
                            {isRTL ? 'المساحة' : 'Area'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 p-3">
                    <Link
                      to={`/properties/${prop.publicId}`}
                      className="flex-1"
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                      >
                        {t('common.view')}
                      </Button>
                    </Link>

                    {prop.status === 'Sold' ? (
                      <Button
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        onClick={() => setReopenTargetId(prop.publicId || null)}
                      >
                        {t('property.reopenProperty')}
                      </Button>
                    ) : (
                      <>
                        <Link
                          to={`/owner/properties/${prop.publicId}/edit`}
                          className="flex-1"
                        >
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                          >
                            {t('common.edit')}
                          </Button>
                        </Link>

                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteTargetId(prop.publicId || null)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Reopen Confirmation Modal */}
        <Modal
          isOpen={reopenTargetId !== null}
          onClose={() => setReopenTargetId(null)}
          title={t('property.reopenConfirmTitle')}
        >
          <div className="space-y-5 py-4">
            <div className="flex items-start gap-3 rounded-2xl bg-blue-50 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <RotateCcw className="h-5 w-5" />
              </div>

              <p className="text-sm leading-6 text-slate-600">
                {t('property.reopenConfirmDesc')}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setReopenTargetId(null)}
              >
                {t('common.cancel')}
              </Button>

              <Button
                variant="primary"
                isLoading={reopenMutation.isPending}
                onClick={handleReopen}
              >
                <RotateCcw className="h-4 w-4" />
                {t('property.reopenProperty')}
              </Button>
            </div>
          </div>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={deleteTargetId !== null}
          onClose={() => setDeleteTargetId(null)}
          title={t('property.deleteProperty')}
        >
          <div className="space-y-5 py-4">
            <div className="flex items-start gap-3 rounded-2xl bg-red-50 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>

              <p className="text-sm leading-6 text-slate-600">
                {t('property.confirmDelete')}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setDeleteTargetId(null)}
              >
                {t('common.cancel')}
              </Button>

              <Button
                variant="danger"
                isLoading={deleteMutation.isPending}
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4" />
                {t('property.deleteProperty')}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </main>
  );
};
