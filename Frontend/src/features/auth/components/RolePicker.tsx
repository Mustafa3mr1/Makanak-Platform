import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Home, CheckCircle2 } from 'lucide-react';

export interface RolePickerProps {
  value: 'Owner' | 'Seeker';
  onChange: (role: 'Owner' | 'Seeker') => void;
  className?: string;
}

export const RolePicker: React.FC<RolePickerProps> = ({ value, onChange, className = '' }) => {
  const { t } = useTranslation();

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-semibold text-text-primary">
        {t('auth.selectRole')}
      </label>

      <div
        role="radiogroup"
        aria-label={t('auth.selectRole')}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {/* Seeker Option */}
        <button
          type="button"
          role="radio"
          aria-checked={value === 'Seeker'}
          onClick={() => onChange('Seeker')}
          className={`p-3.5 rounded-xl border text-start transition-all relative flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            value === 'Seeker'
              ? 'border-primary bg-primary-soft/40 ring-2 ring-primary/20 shadow-xs'
              : 'border-line bg-surface hover:bg-slate-50'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              value === 'Seeker' ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary'
            }`}
          >
            <Search className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0 pe-5">
            <span className="text-xs font-bold text-text-primary block">
              {t('auth.roleSeeker')}
            </span>
            <span className="text-[11px] text-text-secondary block mt-0.5 leading-snug">
              Browse homes and submit 2-round offers.
            </span>
          </div>

          {value === 'Seeker' && (
            <div className="absolute top-3 end-3 text-primary">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
        </button>

        {/* Owner Option */}
        <button
          type="button"
          role="radio"
          aria-checked={value === 'Owner'}
          onClick={() => onChange('Owner')}
          className={`p-3.5 rounded-xl border text-start transition-all relative flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            value === 'Owner'
              ? 'border-primary bg-primary-soft/40 ring-2 ring-primary/20 shadow-xs'
              : 'border-line bg-surface hover:bg-slate-50'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              value === 'Owner' ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary'
            }`}
          >
            <Home className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0 pe-5">
            <span className="text-xs font-bold text-text-primary block">
              {t('auth.roleOwner')}
            </span>
            <span className="text-[11px] text-text-secondary block mt-0.5 leading-snug">
              List properties and receive offers with counter rounds.
            </span>
          </div>

          {value === 'Owner' && (
            <div className="absolute top-3 end-3 text-primary">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
        </button>
      </div>
    </div>
  );
};
