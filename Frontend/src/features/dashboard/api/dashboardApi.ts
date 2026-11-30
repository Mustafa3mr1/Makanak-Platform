import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type { OwnerDashboardDto, SeekerDashboardDto } from '@/shared/api/types';

export interface DashboardApi {
  getOwnerDashboard(): Promise<OwnerDashboardDto>;
  getSeekerDashboard(): Promise<SeekerDashboardDto>;
}

export const httpDashboardApi: DashboardApi = {
  async getOwnerDashboard() {
    const response = await apiClient.get<OwnerDashboardDto>('/api/Dashboard/owner');
    return response.data;
  },

  async getSeekerDashboard() {
    const response = await apiClient.get<SeekerDashboardDto>('/api/Dashboard/seeker');
    return response.data;
  },
};

export const mockDashboardApi: DashboardApi = {
  async getOwnerDashboard() {
    return {
      totalProperties: 3,
      availableProperties: 2,
      pendingOffers: 1,
      totalOffers: 3,
      acceptedDeals: 1,
      soldProperties: 1,
      rentedProperties: 0,
      rejectedOffers: 1,
    };
  },

  async getSeekerDashboard() {
    return {
      totalOffers: 4,
      pending: 1,
      countered: 1,
      accepted: 1,
      rejected: 1,
    };
  },
};

export const dashboardApi: DashboardApi = {
  async getOwnerDashboard() {
    if (apiFlags.useMockDashboard) return mockDashboardApi.getOwnerDashboard();
    try {
      return await httpDashboardApi.getOwnerDashboard();
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockDashboardApi.getOwnerDashboard();
      throw err;
    }
  },

  async getSeekerDashboard() {
    if (apiFlags.useMockDashboard) return mockDashboardApi.getSeekerDashboard();
    try {
      return await httpDashboardApi.getSeekerDashboard();
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockDashboardApi.getSeekerDashboard();
      throw err;
    }
  },
};
