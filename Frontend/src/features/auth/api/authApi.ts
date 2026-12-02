import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  LoginRequestDto,
  RegisterRequestDto,
  AuthResponseDto,
  UserType,
} from '@/shared/api/types';

export interface AuthApi {
  login(dto: LoginRequestDto): Promise<AuthResponseDto>;
  register(dto: RegisterRequestDto): Promise<AuthResponseDto>;
  logout(): Promise<void>;
}

export const httpAuthApi: AuthApi = {
  async login(dto) {
    const response = await apiClient.post<AuthResponseDto>('/api/Auth/login', dto);
    return response.data;
  },

  async register(dto) {
    const response = await apiClient.post<AuthResponseDto>('/api/Auth/register', dto);
    return response.data;
  },

  async logout() {
    await apiClient.post('/api/Auth/logout');
  },
};

// Deterministic mock used only when `apiFlags.useMockAuth` is enabled explicitly.
// It derives the role from the submitted email so it can never return a profile
// that contradicts the account being signed into.
const mockRoleFor = (email: string | null | undefined): UserType => {
  const value = (email ?? '').toLowerCase();
  if (value.includes('admin')) return 'Admin';
  if (value.includes('owner')) return 'Owner';
  return 'Seeker';
};

const mockFullNameFor = (role: UserType): string => {
  if (role === 'Admin') return 'Makanak Admin';
  if (role === 'Owner') return 'Dr. Tariq El-Masry';
  return 'Ahmed Hassan';
};

export const mockAuthApi: AuthApi = {
  async login(dto) {
    const role = mockRoleFor(dto.email);
    return {
      token: `mock-jwt-token-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 60 min
      user: {
        publicId: `mock-${role.toLowerCase()}-${Date.now()}`,
        fullName: mockFullNameFor(role),
        email: dto.email || 'seeker@makanak.com',
        userType: role,
        phoneNumber: '+20 100 123 4567',
      },
    };
  },

  async register(dto) {
    return {
      token: `mock-jwt-token-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: {
        publicId: `usr-${Date.now()}`,
        fullName: dto.fullName || 'New User',
        email: dto.email || 'user@makanak.com',
        userType: dto.userType || 'Seeker',
        phoneNumber: dto.phoneNumber || null,
      },
    };
  },

  async logout() {},
};

export const authApi: AuthApi = {
  async login(dto) {
    if (apiFlags.useMockAuth) return mockAuthApi.login(dto);
    // No silent mock fallback: a failed/unauthorized login must surface as an
    // error instead of fabricating a session with a different account's profile.
    return httpAuthApi.login(dto);
  },

  async register(dto) {
    if (apiFlags.useMockAuth) return mockAuthApi.register(dto);
    return httpAuthApi.register(dto);
  },

  async logout() {
    if (apiFlags.useMockAuth) return mockAuthApi.logout();
    return httpAuthApi.logout();
  },
};
