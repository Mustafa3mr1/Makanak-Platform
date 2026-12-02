import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/shared/api/client', () => ({
  apiClient: { post: vi.fn() },
}));

import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../store/authStore';
import type { AuthResponseDto } from '@/shared/api/types';

// Node 22 ships an experimental `localStorage` global that is undefined in
// Vitest, which can shadow jsdom's implementation. Provide a deterministic
// in-memory Storage for these assertions.
const memoryStorage = (() => {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
  } as Storage;
})();

const seekerSession: AuthResponseDto = {
  token: 'seeker-token',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  user: {
    publicId: 'seeker-1',
    fullName: 'Ahmed Hassan',
    email: 'seeker1@makanak.com',
    userType: 'Seeker',
    phoneNumber: '+20 100 000 0000',
  },
};

const adminSession: AuthResponseDto = {
  token: 'admin-token',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  user: {
    publicId: 'admin-1',
    fullName: 'Platform Admin',
    email: 'admin@makanak.com',
    userType: 'Admin',
  },
};

describe('Auth session isolation', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage,
      configurable: true,
    });
    memoryStorage.clear();
    vi.clearAllMocks();
    useAuthStore.getState().clearSession();
    apiFlags.useMockAuth = false;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  it('replaces the previous account instead of merging profiles', () => {
    useAuthStore.getState().setAuth(seekerSession);
    expect(useAuthStore.getState().user?.fullName).toBe('Ahmed Hassan');
    expect(useAuthStore.getState().user?.userType).toBe('Seeker');

    useAuthStore.getState().setAuth(adminSession);

    const state = useAuthStore.getState();
    expect(state.token).toBe('admin-token');
    expect(state.isAuthenticated).toBe(true);
    expect(state.user).toEqual({
      publicId: 'admin-1',
      fullName: 'Platform Admin',
      email: 'admin@makanak.com',
      userType: 'Admin',
      phoneNumber: null,
    });

    const persisted = JSON.parse(memoryStorage.getItem('makanak_auth') as string);
    expect(persisted.token).toBe('admin-token');
    expect(persisted.user.email).toBe('admin@makanak.com');
    expect(persisted.user.fullName).toBe('Platform Admin');
    expect(persisted.user.userType).toBe('Admin');
  });

  it('does not fall back to a mock session when the API login fails', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(
      Object.assign(new Error('Network Error'), { status: 0 })
    );

    await expect(
      authApi.login({ email: 'admin@makanak.com', password: 'Admin@12345' })
    ).rejects.toThrow();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('clears token, profile and persisted session on logout', () => {
    useAuthStore.getState().setAuth(adminSession);
    expect(memoryStorage.getItem('makanak_auth')).not.toBeNull();

    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.expiresAt).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(memoryStorage.getItem('makanak_auth')).toBeNull();
  });
});
