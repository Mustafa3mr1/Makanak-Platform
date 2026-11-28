import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OfferStatus } from '@/shared/api/types';
import { Badge, type BadgeVariant } from '@/shared/ui/Badge';

export interface OfferStatusBadgeProps {
  status?: OfferStatus | null;
  roundNumber?: number | null;
  className?: string;
}

export const OfferStatusBadge: React.FC<OfferStatusBadgeProps> = ({
  status,
  roundNumber,
  className = '',
}) => {
  const { t } = useTranslation();

  let variant: BadgeVariant = 'neutral';
  let label = status || 'Unknown';

  switch (status) {
    case 'Pending':
      variant = 'warning';
      label = t('negotiation.statusPending');
      break;
    case 'Countered':
      variant = 'pending';
      label = roundNumber === 2 ? t('negotiation.statusCountered') : t('negotiation.counterOffer');
      break;
    case 'Accepted':
      variant = 'success';
      label = t('negotiation.statusAccepted');
      break;
    case 'Rejected':
      variant = 'error';
      label = t('negotiation.statusRejected');
      break;
  }

  return (
    <Badge variant={variant} size="md" className={className}>
      {label}
    </Badge>
  );
};
