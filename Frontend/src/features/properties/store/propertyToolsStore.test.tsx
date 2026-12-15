import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponseDto, PropertyListItemDto } from '@/shared/api/types';
import { useAuthStore } from '@/features/auth/store/authStore';
import {
  activatePropertyToolsIdentity,
  favoritesStorageKey,
  usePropertyToolsStore,
} from './propertyToolsStore';

const memoryStorage = (() => {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, String(value)),
    removeItem: (key: string) => map.delete(key),
    clear: () => map.clear(),
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() { return map.size; },
  } as Storage;
})();

const session = (publicId: string): AuthResponseDto => ({
  token: `token-${publicId}`,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  user: { publicId, fullName: publicId, email: `${publicId}@example.test`, userType: 'Seeker' },
});

const property = { publicId: 'property-1', title: 'Saved listing' } as PropertyListItemDto;

describe('favorites identity isolation (P-07)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', { value: memoryStorage, configurable: true });
    memoryStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    act(() => useAuthStore.getState().clearSession());
  });

  it('keeps account favorites isolated across logout, account switch, and return login', () => {
    const { result } = renderHook(() => usePropertyToolsStore((state) => ({
      favorites: state.favorites,
      toggleFavorite: state.toggleFavorite,
    })));

    act(() => useAuthStore.getState().setAuth(session('user-a')));
    act(() => result.current.toggleFavorite(property));
    expect(result.current.favorites.map((item) => item.publicId)).toEqual(['property-1']);
    expect(memoryStorage.getItem(favoritesStorageKey('user-a'))).not.toBeNull();

    act(() => useAuthStore.getState().logout());
    expect(result.current.favorites).toEqual([]);

    act(() => useAuthStore.getState().setAuth(session('user-b')));
    expect(result.current.favorites).toEqual([]);

    act(() => useAuthStore.getState().setAuth(session('user-a')));
    expect(result.current.favorites.map((item) => item.publicId)).toEqual(['property-1']);
  });

  it('uses an isolated guest list and hides mismatched identities during switching', () => {
    const { result } = renderHook(() => usePropertyToolsStore((state) => ({
      favorites: state.favorites,
      toggleFavorite: state.toggleFavorite,
    })));

    act(() => result.current.toggleFavorite(property));
    expect(result.current.favorites.map((item) => item.publicId)).toEqual(['property-1']);
    expect(memoryStorage.getItem('makanak_favorites_guest')).not.toBeNull();

    act(() => useAuthStore.getState().setAuth(session('user-a')));
    expect(result.current.favorites).toEqual([]);

    act(() => result.current.toggleFavorite({ ...property, publicId: 'user-a-property' }));
    act(() => activatePropertyToolsIdentity('user-b'));
    expect(result.current.favorites).toEqual([]);

    act(() => useAuthStore.getState().clearSession());
    expect(result.current.favorites.map((item) => item.publicId)).toEqual(['property-1']);
  });
});
