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

// The API stores UTC, but values read back from SQL Server arrive without a "Z".
// Without it the browser would treat them as local time.
export const parseApiDate = (value: string): Date =>
  new Date(/T[\d:.]+$/.test(value) ? `${value}Z` : value);

export const formatDate = (dateString?: string | null, locale = 'en'): string => {
  if (!dateString) return '';
  const date = parseApiDate(dateString);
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
  const date = parseApiDate(dateString);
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

export const stripPriceFormatting = (raw: string): string =>
  raw.replace(/,/g, '').trim();

export const formatPriceInput = (raw: string): string => {
  // Convert Arabic-Indic digits (٠-٩) to Western digits (0-9)
  const western = raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  const cleaned = western.replace(/[^0-9.]/g, '');
  if (!cleaned) return '';

  const dotIdx = cleaned.indexOf('.');
  const hasDot = dotIdx !== -1;
  const intRaw = hasDot ? cleaned.slice(0, dotIdx) : cleaned;
  const decRaw = hasDot ? cleaned.slice(dotIdx + 1).replace(/\./g, '') : '';

  const formattedInt = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return hasDot ? `${formattedInt}.${decRaw}` : formattedInt;
};
