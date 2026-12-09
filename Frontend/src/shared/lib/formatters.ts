export const formatEgp = (amount?: number | null, locale = 'en'): string => {
  const isArabic = locale.toLowerCase().startsWith('ar');
  if (amount == null || isNaN(amount)) return isArabic ? '0 ج.م' : '0 EGP';
  const formatted = new Intl.NumberFormat(isArabic ? 'ar-EG' : 'en-EG', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

  return isArabic ? `${formatted} ج.م` : `${formatted} EGP`;
};

export const formatArea = (areaSqm?: number | null, unit = 'm²'): string => {
  if (areaSqm == null || isNaN(areaSqm)) return `0 ${unit}`;
  return `${areaSqm.toLocaleString()} ${unit}`;
};

export const formatDate = (dateString?: string | null, locale = 'en'): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const isArabic = locale.toLowerCase().startsWith('ar');
  return new Intl.DateTimeFormat(isArabic ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

export const formatDateTime = (dateString?: string | null, locale = 'en'): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const isArabic = locale.toLowerCase().startsWith('ar');
  return new Intl.DateTimeFormat(isArabic ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};
