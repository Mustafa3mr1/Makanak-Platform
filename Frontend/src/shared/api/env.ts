// Default to the live deployment so a fresh clone works without any local .env file.
// Override per-machine with VITE_API_BASE_URL in .env / .env.local (both gitignored).
export const DEFAULT_API_BASE_URL = 'https://makanak-api.runasp.net';

export const apiBaseUrl: string =
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;
