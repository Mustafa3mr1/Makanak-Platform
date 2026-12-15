import { create } from 'zustand';
import type { AuthResponseDto, UserProfileDto } from '@/shared/api/types';
import { apiBaseUrl } from '@/shared/api/env';
import { activatePropertyToolsIdentity } from '@/features/properties/store/propertyToolsStore';
import { setCurrentUserIdentity } from './currentUserIdentity';

interface AuthState {
  token: string | null;
  expiresAt: string | null;
  user: UserProfileDto | null;
  isAuthenticated: boolean;
  setAuth: (response: AuthResponseDto) => void;
  clearSession: () => void;
  logout: () => void;
  updateUser: (updatedProfile: Partial<UserProfileDto>) => void;
}

interface StoredSession {
  token: string | null;
  expiresAt: string | null;
  user: UserProfileDto | null;
}

const STORAGE_KEY = 'makanak_auth';

const EMPTY_SESSION: StoredSession = { token: null, expiresAt: null, user: null };

const storage = (): Storage | null => {
  try {
    // Prefer the browser window (jsdom in tests, real browser at runtime).
    // Falls back gracefully during SSR where `window` does not exist.
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
    return null;
  } catch {
    return null;
  }
};

// Rebuild the profile from known fields only. This guarantees a login can never
// inherit stray fields (name, role, phone...) left over from a previous account.
const normalizeUser = (user: UserProfileDto | null | undefined): UserProfileDto | null => {
  if (!user) return null;
  return {
    publicId: user.publicId,
    fullName: user.fullName ?? null,
    email: user.email ?? null,
    userType: user.userType,
    phoneNumber: user.phoneNumber ?? null,
  };
};

const persist = (session: StoredSession): void => {
  const ls = storage();
  if (!ls) return;
  try {
    if (session.token) {
      ls.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      ls.removeItem(STORAGE_KEY);
    }
  } catch (e) {
    console.error('Failed to persist auth state', e);
  }
};

// Load stored session if still valid
const getInitialState = (): StoredSession => {
  const ls = storage();
  try {
    const raw = ls?.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SESSION;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed?.token) {
      ls?.removeItem(STORAGE_KEY);
      return EMPTY_SESSION;
    }
    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
      ls?.removeItem(STORAGE_KEY);
      return EMPTY_SESSION;
    }
    return {
      token: parsed.token,
      expiresAt: parsed.expiresAt ?? null,
      user: normalizeUser(parsed.user),
    };
  } catch {
    ls?.removeItem(STORAGE_KEY);
    return EMPTY_SESSION;
  }
};

const initialSession = getInitialState();
setCurrentUserIdentity(initialSession.user?.publicId ?? null);
activatePropertyToolsIdentity(initialSession.user?.publicId ?? null);

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initialSession.token,
  expiresAt: initialSession.expiresAt,
  user: initialSession.user,
  isAuthenticated: !!initialSession.token,

  setAuth: (response: AuthResponseDto) => {
    // Drop the previous session first so a new login can never merge old
    // profile fields, role, or JWT with the freshly authenticated response.
    persist(EMPTY_SESSION);

    const token = response?.token ?? null;
    const session: StoredSession = {
      token,
      expiresAt: response?.expiresAt ?? null,
      user: token ? normalizeUser(response?.user) : null,
    };

    persist(session);
    activatePropertyToolsIdentity(session.user?.publicId ?? null);

    set({
      token: session.token,
      expiresAt: session.expiresAt,
      user: session.user,
      isAuthenticated: !!session.token,
    });
    setCurrentUserIdentity(session.user?.publicId ?? null);
  },

  clearSession: () => {
    persist(EMPTY_SESSION);
    activatePropertyToolsIdentity(null);
    set({ ...EMPTY_SESSION, isAuthenticated: false });
    setCurrentUserIdentity(null);
  },

  logout: () => {
    const token = get().token;

    // Local state is cleared immediately and unconditionally, even if the
    // best-effort server call below fails or hangs.
    get().clearSession();

    if (token && typeof fetch === 'function') {
      try {
        void fetch(`${apiBaseUrl}/api/Auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => undefined);
      } catch {
        // Best-effort only: local session is already cleared.
      }
    }
  },

  updateUser: (updatedProfile: Partial<UserProfileDto>) => {
    set((state) => {
      if (!state.user || !state.token) return state;
      const newUser = normalizeUser({ ...state.user, ...updatedProfile });
      const session: StoredSession = {
        token: state.token,
        expiresAt: state.expiresAt,
        user: newUser,
      };
      persist(session);
      return { user: newUser };
    });
  },
}));
