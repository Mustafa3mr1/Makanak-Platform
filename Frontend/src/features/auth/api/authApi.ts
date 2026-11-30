import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  LoginRequestDto,
  RegisterRequestDto,
  AuthResponseDto,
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

export const mockAuthApi: AuthApi = {
  async login(dto) {
    const isOwner = dto.email?.toLowerCase().includes('owner');
    return {
      token: `mock-jwt-token-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 60 min
      user: {
        publicId: isOwner ? 'c1a4e219-90b5-4e78-98f2-bb4433aa1101' : 'user-seeker-1111-2222-333333333333',
        fullName: isOwner ? 'Dr. Tariq El-Masry' : 'Ahmed Hassan',
        email: dto.email || 'seeker@makanak.com',
        userType: isOwner ? 'Owner' : 'Seeker',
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
    try {
      return await httpAuthApi.login(dto);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockAuthApi.login(dto);
      throw err;
    }
  },

  async register(dto) {
    if (apiFlags.useMockAuth) return mockAuthApi.register(dto);
    try {
      return await httpAuthApi.register(dto);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockAuthApi.register(dto);
      throw err;
    }
  },

  async logout() {
    if (apiFlags.useMockAuth) return mockAuthApi.logout();
    return httpAuthApi.logout();
  },
};
