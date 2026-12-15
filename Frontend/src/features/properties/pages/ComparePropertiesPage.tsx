import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getPropertyTypeLabel } from '../utils';
import { Scale, Trash2, X, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { formatArea, formatEgp } from '@/shared/lib/formatters';
import { getImageUrl } from '@/shared/api/env';
import { getListingTypeBadge, getPropertyStatusBadge } from '../utils';
import { usePropertyToolsStore } from '../store/propertyToolsStore';

const FALLBACK_IMAGE = 'https://placehold.co/600x400?text=Property';

export const ComparePropertiesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const navigate = useNavigate();
  const { compareList, removeFromCompare, clearCompare } = usePropertyToolsStore();

  const pricePerSqmList = compareList.map((p) =>
    p.price && p.areaSqm && p.areaSqm > 0 ? Math.round(p.price / p.areaSqm) : null
  );
  const validPrices = compareList.map((p) => p.price ?? Infinity).filter((v) => v < Infinity);
  const lowestPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const validSqmPrices = pricePerSqmList.filter((v): v is number => v !== null);
  const lowestPricePerSqm = validSqmPrices.length > 0 ? Math.min(...validSqmPrices) : null;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#142D4E] flex items-center gap-2.5">
            <Scale className="w-7 h-7 text-blue-600" />
            <span>{isRTL ? 'مقارنة العقارات' : 'Compare Properties'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRTL
              ? 'قارن بين المواصفات والسعر وسعر المتر لاختيار أنسب عقار.'
              : 'Compare specifications, total price, and price per m² side-by-side.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/properties')}>
            {isRTL ? 'إضافة عقارات' : 'Add More'}
          </Button>
          {compareList.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Trash2 size={15} />}
              onClick={clearCompare}
            >
              {isRTL ? 'مسح المقارنة' : 'Clear'}
            </Button>
          )}
        </div>
      </div>

      {compareList.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <EmptyState
            icon={Scale}
            title={isRTL ? 'لا توجد عقارات للمقارنة' : 'No Properties Selected'}
            description={
              isRTL
                ? 'اضغط على أيقونة الميزان (قارن) على 2 أو 3 عقارات لمقارنتها جنباً إلى جنب.'
                : 'Select up to 3 properties using the compare icon on any listing card.'
            }
            actionLabel={isRTL ? 'تصفح العقارات' : 'Browse Properties'}
            onAction={() => navigate('/properties')}
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                <th className="w-44 p-4 text-start text-xs font-bold uppercase tracking-wide text-slate-500 align-top">
                  {isRTL ? 'المواصفة' : 'Attribute'}
                </th>
                {compareList.map((prop) => (
                  <th key={prop.publicId} className="p-4 text-start align-top min-w-[220px]">
                    <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-slate-100 mb-3">
                      <img
                        src={getImageUrl(prop.primaryImageUrl) || FALLBACK_IMAGE}
                        alt={prop.title || 'Property'}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => prop.publicId && removeFromCompare(prop.publicId)}
                        aria-label={isRTL ? 'إزالة من المقارنة' : 'Remove from compare'}
                        className="absolute top-2 end-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-red-600 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <Link
                      to={`/properties/${prop.publicId}`}
                      className="font-extrabold text-base text-[#142D4E] hover:text-blue-600 line-clamp-2"
                    >
                      {prop.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-semibold text-slate-600">
                  {isRTL ? 'السعر' : 'Price'}
                </td>
                {compareList.map((prop) => {
                  const isBest = lowestPrice !== null && prop.price === lowestPrice && compareList.length > 1;
                  return (
                    <td key={prop.publicId} className="p-4">
                      <span className="text-lg font-extrabold text-blue-700">
                        {formatEgp(prop.price, i18n.language)}
                      </span>
                      {isBest && (
                        <Badge variant="success" size="sm" className="ms-2">
                          {isRTL ? 'الأقل سعراً' : 'Best Price'}
                        </Badge>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">
                  {isRTL ? 'سعر المتر المربع' : 'Price / m²'}
                </td>
                {compareList.map((prop, idx) => {
                  const sqmPrice = pricePerSqmList[idx];
                  const isBest =
                    lowestPricePerSqm !== null && sqmPrice === lowestPricePerSqm && compareList.length > 1;
                  return (
                    <td key={prop.publicId} className="p-4 font-bold text-slate-800">
                      {sqmPrice !== null ? (
                        <>
                          {formatEgp(sqmPrice, i18n.language)} / {isRTL ? 'م²' : 'm²'}
                          {isBest && (
                            <Badge variant="success" size="sm" className="ms-2">
                              {isRTL ? 'أفضل قيمة' : 'Best Value'}
                            </Badge>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.city')}</td>
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4 text-slate-800 font-medium">
                    {prop.city || '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.listingType')}</td>
                {compareList.map((prop) => {
                  const listing = getListingTypeBadge(prop.listingType, t);
                  const status = getPropertyStatusBadge(prop.status, prop.listingType, t);
                  return (
                    <td key={prop.publicId} className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={listing.variant} size="sm">{listing.label}</Badge>
                        <Badge variant={status.variant} size="sm">{status.label}</Badge>
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.propertyType')}</td>
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4 text-slate-800">
                    {prop.propertyType ? getPropertyTypeLabel(prop.propertyType, t) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.area')}</td>
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4 font-semibold text-slate-800">
                    {formatArea(prop.areaSqm)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.bedrooms')}</td>
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4 text-slate-800">{prop.bedrooms ?? '—'}</td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-slate-600">{t('property.bathrooms')}</td>
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4 text-slate-800">{prop.bathrooms ?? '—'}</td>
                ))}
              </tr>

              <tr>
                <td className="p-4" />
                {compareList.map((prop) => (
                  <td key={prop.publicId} className="p-4">
                    <Link to={`/properties/${prop.publicId}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        rightIcon={isRTL ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
                      >
                        {t('property.viewDetails', 'View Details')}
                      </Button>
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
