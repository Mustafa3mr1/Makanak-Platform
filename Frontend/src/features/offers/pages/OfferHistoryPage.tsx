import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageSquare, AlertTriangle } from 'lucide-react';
import type { OfferStatus } from '@/shared/api/types';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Pagination } from '@/shared/ui/Pagination';
import { Button } from '@/shared/ui/Button';
import { useMyOffers } from '../hooks/useOffers';
import { OfferCard } from '../components/OfferCard';

const VALID_OFFER_STATUSES: OfferStatus[] = ['Pending', 'Countered', 'Accepted', 'Rejected'];

export const OfferHistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status') as OfferStatus | null;
  const initialStatus: OfferStatus | 'All' =
    urlStatus && VALID_OFFER_STATUSES.includes(urlStatus) ? urlStatus : 'All';

  const [page, setPage] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState<OfferStatus | 'All'>(initialStatus);

  useEffect(() => {
    setSelectedStatus(initialStatus);
    setPage(1);
  }, [initialStatus]);

  const statusFilter = selectedStatus === 'All' ? undefined : selectedStatus;
  const { data, isLoading, isError, refetch } = useMyOffers(page, 10, statusFilter);

  const items = data?.items || [];
  const totalPages = data?.totalPages || 1;

  const tabs: { label: string; value: OfferStatus | 'All' }[] = [
    { label: t('property.all'), value: 'All' },
    { label: t('negotiation.statusPending'), value: 'Pending' },
    { label: t('negotiation.counterOffer'), value: 'Countered' },
    { label: t('negotiation.statusAccepted'), value: 'Accepted' },
    { label: t('negotiation.statusRejected'), value: 'Rejected' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Page Title: Explicitly Offer History per Binding Decision 6 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary">
            {t('nav.offerHistory')}
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            {t('negotiation.offerHistorySubtitle')}
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const isActive = selectedStatus === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setSelectedStatus(tab.value);
                setPage(1);
                if (tab.value === 'All') {
                  setSearchParams({});
                } else {
                  setSearchParams({ status: tab.value });
                }
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-white text-primary shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {isError && (
        <div className="p-8 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <AlertTriangle className="w-10 h-10 text-error mx-auto" />
          <p className="text-sm font-bold text-text-primary">{t('common.errorOccurred')}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-5 bg-surface border border-line rounded-card flex gap-4">
              <Skeleton className="w-24 h-24 rounded-xl" />
              <div className="space-y-2 flex-1">
                <Skeleton className="w-1/3 h-5 rounded" />
                <Skeleton className="w-1/2 h-4 rounded" />
                <Skeleton className="w-1/4 h-3 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={MessageSquare}
          title={t('negotiation.noOffersTitle')}
          description={
            selectedStatus === 'All'
              ? t('negotiation.noOffersAllDesc')
              : t('negotiation.noOffersDesc')
          }
          actionLabel={
            selectedStatus === 'All' ? t('home.ctaBrowse') : t('property.clearFilters')
          }
          onAction={() => {
            if (selectedStatus === 'All') {
              navigate('/properties');
            } else {
              setSelectedStatus('All');
              setPage(1);
            }
          }}
        />
      )}

      {/* List of Offers */}
      {!isLoading && !isError && items.length > 0 && (
        <div className="space-y-3">
          {items.map((offer) => (
            <OfferCard key={offer.publicId} offer={offer} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-4">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      )}
    </div>
  );
};
