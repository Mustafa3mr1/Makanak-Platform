import { create } from 'zustand';

interface CurrentUserIdentityState {
  publicId: string | null;
  setPublicId: (publicId: string | null) => void;
}

export const useCurrentUserIdentity = create<CurrentUserIdentityState>((set) => ({
  publicId: null,
  setPublicId: (publicId) => set({ publicId }),
}));

export function setCurrentUserIdentity(publicId: string | null | undefined): void {
  useCurrentUserIdentity.getState().setPublicId(publicId ?? null);
}
