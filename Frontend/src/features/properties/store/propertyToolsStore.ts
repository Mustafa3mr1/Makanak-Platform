import { create } from 'zustand';
import type { PropertyListItemDto } from '@/shared/api/types';

export const MAX_COMPARE_ITEMS = 3;

const FAVORITES_KEY = 'makanak_favorites';
const COMPARE_KEY = 'makanak_compare';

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
  favorites: PropertyListItemDto[];
  compareList: PropertyListItemDto[];
  toggleFavorite: (property: PropertyListItemDto) => boolean;
  removeFavorite: (publicId: string) => void;
  clearFavorites: () => void;
  toggleCompare: (property: PropertyListItemDto) => 'added' | 'removed' | 'full';
  removeFromCompare: (publicId: string) => void;
  clearCompare: () => void;
}

export const usePropertyToolsStore = create<PropertyToolsState>((set, get) => ({
  favorites: loadList(FAVORITES_KEY),
  compareList: loadList(COMPARE_KEY),

  toggleFavorite: (property) => {
    const id = property.publicId;
    if (!id) return false;
    const current = get().favorites;
    const exists = current.some((p) => p.publicId === id);
    const next = exists
      ? current.filter((p) => p.publicId !== id)
      : [property, ...current];
    saveList(FAVORITES_KEY, next);
    set({ favorites: next });
    return !exists;
  },

  removeFavorite: (publicId) => {
    const next = get().favorites.filter((p) => p.publicId !== publicId);
    saveList(FAVORITES_KEY, next);
    set({ favorites: next });
  },

  clearFavorites: () => {
    saveList(FAVORITES_KEY, []);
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
