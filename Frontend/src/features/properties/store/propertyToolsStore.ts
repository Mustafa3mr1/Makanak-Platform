import { create } from 'zustand';
import { useCurrentUserIdentity } from '@/features/auth/store/currentUserIdentity';
import type { PropertyListItemDto } from '@/shared/api/types';

export const MAX_COMPARE_ITEMS = 3;

const LEGACY_FAVORITES_KEY = 'makanak_favorites';
const COMPARE_KEY = 'makanak_compare';

export const favoritesStorageKey = (publicId: string | null | undefined) =>
  publicId ? `makanak_favorites_${publicId}` : 'makanak_favorites_guest';

function loadList(key: string): PropertyListItemDto[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveList(key: string, list: PropertyListItemDto[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

interface PropertyToolsState {
  favoritesIdentity: string;
  favorites: PropertyListItemDto[];
  compareList: PropertyListItemDto[];
  toggleFavorite: (property: PropertyListItemDto) => boolean;
  removeFavorite: (publicId: string) => void;
  clearFavorites: () => void;
  activateFavoritesIdentity: (publicId: string | null | undefined) => void;
  toggleCompare: (property: PropertyListItemDto) => 'added' | 'removed' | 'full';
  removeFromCompare: (publicId: string) => void;
  clearCompare: () => void;
}

// The old list was global and cannot safely be attributed to any account.
// Drop it once when this module loads; never migrate it to a user or guest.
try {
  if (typeof window !== 'undefined') window.localStorage?.removeItem(LEGACY_FAVORITES_KEY);
} catch {
  // Storage may be unavailable or blocked by browser settings.
}

const usePropertyToolsState = create<PropertyToolsState>((set, get) => ({
  favoritesIdentity: favoritesStorageKey(null),
  favorites: loadList(favoritesStorageKey(null)),
  compareList: loadList(COMPARE_KEY),

  activateFavoritesIdentity: (publicId) => {
    const key = favoritesStorageKey(publicId);
    if (get().favoritesIdentity === key) return;
    set({ favoritesIdentity: key, favorites: loadList(key) });
  },

  toggleFavorite: (property) => {
    const id = property.publicId;
    if (!id) return false;
    const current = get().favorites;
    const exists = current.some((p) => p.publicId === id);
    const next = exists
      ? current.filter((p) => p.publicId !== id)
      : [property, ...current];
    saveList(get().favoritesIdentity, next);
    set({ favorites: next });
    return !exists;
  },

  removeFavorite: (publicId) => {
    const next = get().favorites.filter((p) => p.publicId !== publicId);
    saveList(get().favoritesIdentity, next);
    set({ favorites: next });
  },

  clearFavorites: () => {
    saveList(get().favoritesIdentity, []);
    set({ favorites: [] });
  },

  toggleCompare: (property) => {
    const id = property.publicId;
    if (!id) return 'removed';
    const current = get().compareList;
    const exists = current.some((p) => p.publicId === id);
    if (exists) {
      const next = current.filter((p) => p.publicId !== id);
      saveList(COMPARE_KEY, next);
      set({ compareList: next });
      return 'removed';
    }
    if (current.length >= MAX_COMPARE_ITEMS) {
      return 'full';
    }
    const next = [...current, property];
    saveList(COMPARE_KEY, next);
    set({ compareList: next });
    return 'added';
  },

  removeFromCompare: (publicId) => {
    const next = get().compareList.filter((p) => p.publicId !== publicId);
    saveList(COMPARE_KEY, next);
    set({ compareList: next });
  },

  clearCompare: () => {
    saveList(COMPARE_KEY, []);
    set({ compareList: [] });
  },
}));

type PropertyToolsSelector<T> = (state: PropertyToolsState) => T;

// Guard the brief interval between the auth store and favorites store updates.
// A mismatched identity always renders an empty list, never another account's data.
export function usePropertyToolsStore<T = PropertyToolsState>(
  selector: PropertyToolsSelector<T> = ((state) => state as unknown as T)
) {
  const publicId = useCurrentUserIdentity((state) => state.publicId);
  const state = usePropertyToolsState();
  const scopedState = state.favoritesIdentity === favoritesStorageKey(publicId)
    ? state
    : { ...state, favorites: [] };
  return selector(scopedState);
}

export function activatePropertyToolsIdentity(publicId: string | null | undefined): void {
  usePropertyToolsState.getState().activateFavoritesIdentity(publicId);
}
