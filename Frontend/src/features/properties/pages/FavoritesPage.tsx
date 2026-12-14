import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PropertyCard } from '../components/PropertyCard';
import { usePropertyToolsStore } from '../store/propertyToolsStore';

export const FavoritesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const navigate = useNavigate();
  const { favorites, clearFavorites } = usePropertyToolsStore();

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#142D4E] flex items-center gap-2.5">
            <Heart className="w-7 h-7 text-rose-500 fill-rose-500" />
            <span>{isRTL ? 'العقارات المفضلة' : 'Saved Favorites'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRTL
              ? 'العقارات التي قمت بحفظها للرجوع إليها أو مقارنتها لاحقاً.'
              : 'Properties you saved to revisit or compare before making an offer.'}
          </p>
        </div>

        {favorites.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Trash2 size={15} />}
            onClick={clearFavorites}
          >
            {isRTL ? 'مسح الكل' : 'Clear All'}
          </Button>
        )}
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <EmptyState
            icon={Heart}
            title={isRTL ? 'لا توجد عقارات في المفضلة بعد' : 'No Saved Properties Yet'}
            description={
              isRTL
                ? 'اضغط على أيقونة القلب على أي عقار لحفظه هنا.'
                : 'Tap the heart icon on any property card to save it here.'
            }
            actionLabel={isRTL ? 'تصفح العقارات' : 'Browse Properties'}
            onAction={() => navigate('/properties')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((property) => (
            <PropertyCard key={property.publicId} property={property} />
          ))}
        </div>
      )}
    </div>
  );
};
