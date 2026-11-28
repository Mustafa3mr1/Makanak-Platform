import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  CreateOfferRequestDto,
  CounterOfferRequestDto,
  OfferDetailsDto,
  OfferListItemDtoPagedResult,
} from '@/shared/api/types';

export interface OffersApi {
  create(dto: CreateOfferRequestDto): Promise<OfferDetailsDto>;
  getById(publicId: string): Promise<OfferDetailsDto>;
  getMyOffers(page?: number, pageSize?: number): Promise<OfferListItemDtoPagedResult>;
  getIncomingOffers(page?: number, pageSize?: number): Promise<OfferListItemDtoPagedResult>;
  counter(publicId: string, dto: CounterOfferRequestDto): Promise<OfferDetailsDto>;
  accept(publicId: string): Promise<OfferDetailsDto>;
  reject(publicId: string): Promise<OfferDetailsDto>;
}

export const httpOffersApi: OffersApi = {
  async create(dto) {
    const response = await apiClient.post<OfferDetailsDto>('/api/Offers', dto);
    return response.data;
  },

  async getById(publicId) {
    const response = await apiClient.get<OfferDetailsDto>(`/api/Offers/${publicId}`);
    return response.data;
  },

  async getMyOffers(page = 1, pageSize = 10) {
    const response = await apiClient.get<OfferListItemDtoPagedResult>('/api/Offers/mine', {
      params: { Page: page, PageSize: pageSize },
    });
    return response.data;
  },

  async getIncomingOffers(page = 1, pageSize = 10) {
    const response = await apiClient.get<OfferListItemDtoPagedResult>('/api/Offers/incoming', {
      params: { Page: page, PageSize: pageSize },
    });
    return response.data;
  },

  async counter(publicId, dto) {
    const response = await apiClient.put<OfferDetailsDto>(`/api/Offers/${publicId}/counter`, dto);
    return response.data;
  },

  async accept(publicId) {
    const response = await apiClient.put<OfferDetailsDto>(`/api/Offers/${publicId}/accept`);
    return response.data;
  },

  async reject(publicId) {
    const response = await apiClient.put<OfferDetailsDto>(`/api/Offers/${publicId}/reject`);
    return response.data;
  },
};

export const mockOffersApi: OffersApi = {
  async create(dto) {
    const mockOffer: OfferDetailsDto = {
      publicId: `mock-offer-${Date.now()}`,
      latestPrice: dto.initialPrice,
      myOfferPrice: dto.initialPrice,
      roundNumber: 1,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      allowedActions: ['accept', 'reject', 'counter'],
      property: {
        publicId: dto.propertyPublicId,
        title: 'Selected Property',
        listingType: 'Sale',
        status: 'Pending',
      },
    };
    return mockOffer;
  },

  async getById(publicId) {
    return {
      publicId,
      latestPrice: 2800000,
      myOfferPrice: 2800000,
      roundNumber: 1,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
  },

  async getMyOffers() {
    return { items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 };
  },

  async getIncomingOffers() {
    return { items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 };
  },

  async counter(publicId, dto) {
    return {
      publicId,
      latestPrice: dto.counterPrice,
      roundNumber: 2,
      status: 'Countered',
      createdAt: new Date().toISOString(),
    };
  },

  async accept(publicId) {
    return {
      publicId,
      status: 'Accepted',
      createdAt: new Date().toISOString(),
    };
  },

  async reject(publicId) {
    return {
      publicId,
      status: 'Rejected',
      createdAt: new Date().toISOString(),
    };
  },
};

export const offersApi: OffersApi = {
  async create(dto) {
    if (apiFlags.useMockOffers) return mockOffersApi.create(dto);
    try {
      return await httpOffersApi.create(dto);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockOffersApi.create(dto);
      throw err;
    }
  },

  async getById(id) {
    if (apiFlags.useMockOffers) return mockOffersApi.getById(id);
    return httpOffersApi.getById(id);
  },

  async getMyOffers(page, size) {
    if (apiFlags.useMockOffers) return mockOffersApi.getMyOffers(page, size);
    return httpOffersApi.getMyOffers(page, size);
  },

  async getIncomingOffers(page, size) {
    if (apiFlags.useMockOffers) return mockOffersApi.getIncomingOffers(page, size);
    return httpOffersApi.getIncomingOffers(page, size);
  },

  async counter(id, dto) {
    if (apiFlags.useMockOffers) return mockOffersApi.counter(id, dto);
    return httpOffersApi.counter(id, dto);
  },

  async accept(id) {
    if (apiFlags.useMockOffers) return mockOffersApi.accept(id);
    return httpOffersApi.accept(id);
  },

  async reject(id) {
    if (apiFlags.useMockOffers) return mockOffersApi.reject(id);
    return httpOffersApi.reject(id);
  },
};
