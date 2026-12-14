import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Scale, X } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { MAX_COMPARE_ITEMS, usePropertyToolsStore } from '../store/propertyToolsStore';

export const CompareBar: React.FC = () => {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const { pathname } = useLocation();
  const { compareList, clearCompare } = usePropertyToolsStore();

  if (compareList.length === 0 || pathname === '/compare') {
    return null;
  }

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="fixed bottom-4 inset-x-0 z-40 mx-auto max-w-xl px-4 print:hidden pointer-events-none"
    >
      <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-slate-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600">
            <Scale size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">
              {isRTL
                ? `تم اختيار ${compareList.length} من ${MAX_COMPARE_ITEMS} للمقارنة`
                : `${compareList.length} of ${MAX_COMPARE_ITEMS} selected to compare`}
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {compareList.map((p) => p.title).join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/compare">
            <Button variant="primary" size="sm">
              {isRTL ? 'قارن الآن' : 'Compare'}
            </Button>
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label={isRTL ? 'إلغاء المقارنة' : 'Clear compare list'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
