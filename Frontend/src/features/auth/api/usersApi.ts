import { apiClient } from '@/shared/api/client';
import type { UpdateUserProfileRequestDto, UserProfileDto } from '@/shared/api/types';

export const usersApi = {
  async getMe(): Promise<UserProfileDto> {
    const response = await apiClient.get<UserProfileDto>('/api/Users/me');
    return response.data;
  },

  async updateMe(dto: UpdateUserProfileRequestDto): Promise<UserProfileDto> {
    const response = await apiClient.put<UserProfileDto>('/api/Users/me', dto);
    return response.data;
  },
};
