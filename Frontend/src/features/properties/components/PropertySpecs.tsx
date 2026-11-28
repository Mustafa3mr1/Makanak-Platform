import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bed, Bath, Maximize2, Building2, Tag, Calendar } from 'lucide-react';
import type { PropertyDetailsDto } from '@/shared/api/types';
import { formatArea, formatDate } from '@/shared/lib/formatters';
import { getPropertyTypeLabel, getListingTypeBadge } from '../utils';

export interface PropertySpecsProps {
  property: PropertyDetailsDto;
  className?: string;
}

export const PropertySpecs: React.FC<PropertySpecsProps> = ({ property, className = '' }) => {
  const { t, i18n } = useTranslation();

  const listingBadge = getListingTypeBadge(property.listingType, t);

  const specItems = [
    {
      icon: Maximize2,
      label: t('property.area'),
      // Binding Decision 6: Area row displays area in m² (not a price)
      value: formatArea(property.areaSqm),
    },
    {
      icon: Bed,
      label: t('property.bedrooms'),
      value: property.bedrooms ?? 0,
    },
    {
      icon: Bath,
      label: t('property.bathrooms'),
      value: property.bathrooms ?? 0,
    },
    {
      icon: Building2,
      label: t('property.propertyType'),
      value: getPropertyTypeLabel(property.propertyType, t),
    },
    {
      icon: Tag,
      label: t('property.listingType'),
      value: listingBadge.label,
    },
    {
      icon: Calendar,
      label: t('property.dateListed'),
      value: formatDate(property.createdAt, i18n.language) || '—',
    },
  ];

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 ${className}`}>
      {specItems.map((item, idx) => {
        const IconComponent = item.icon;
        return (
          <div
            key={idx}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-line"
          >
            <div className="w-9 h-9 rounded-lg bg-white border border-line flex items-center justify-center text-primary shrink-0 shadow-xs">
              <IconComponent className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-text-secondary uppercase tracking-wider">
                {item.label}
              </div>
              <div className="text-sm font-bold text-text-primary truncate">
                {item.value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
