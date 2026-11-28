import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export const AuthFooter: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(nextLang);
  };

  return (
    <footer className={`mt-8 pt-6 border-t border-line text-xs text-text-muted flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}>
      <div>
        <span>&copy; {new Date().getFullYear()} Makanak (مكانك). All rights reserved.</span>
      </div>

      <div className="flex items-center gap-4">
        {/* Language Switcher Button */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-line bg-surface text-text-secondary hover:text-primary hover:border-primary transition-all font-semibold"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{i18n.language === 'ar' ? 'English (EN)' : 'العربية (AR)'}</span>
        </button>
      </div>
    </footer>
  );
};
