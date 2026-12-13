import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enCommon from '../../../public/locales/en/common.json';
import arCommon from '../../../public/locales/ar/common.json';

// Translations are bundled at build time (no i18next-http-backend, no runtime
// loadPath), so they are served from the JS bundle itself. This keeps i18n
// independent of Vite's `base`: nothing is fetched from a hardcoded
// "/locales/..." URL that would break under /Makanak-Platform/ on GitHub Pages.

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar'],
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    resources: {
      en: {
        common: enCommon,
      },
      ar: {
        common: arCommon,
      },
    },
    defaultNS: 'common',
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

// Synchronize document dir and lang attributes on change
const applyDocumentDirection = (lng: string) => {
  const isArabic = lng.toLowerCase().startsWith('ar');
  const dir = isArabic ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = isArabic ? 'ar' : 'en';
};

applyDocumentDirection(i18n.language || 'en');

i18n.on('languageChanged', (lng) => {
  applyDocumentDirection(lng);
});

export default i18n;
