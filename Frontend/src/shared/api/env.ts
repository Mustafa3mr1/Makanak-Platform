
export const DEFAULT_API_BASE_URL = 'https://makanak-api.runasp.net';

export const apiBaseUrl: string =
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;

export const getImageUrl = (imageUrl?: string | null): string => {
  if (!imageUrl) return '';

  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  return `${apiBaseUrl.replace(/\/$/, '')}/${imageUrl.replace(/^\//, '')}`;
};
