import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  CreateOfferRequestDto,
  CounterOfferRequestDto,
  OfferDetailsDto,
  OfferListItemDtoPagedResult,
} from '@/shared/api/types';
import { MOCK_OFFERS, MOCK_OFFER_LIST_ITEMS, MOCK_INCOMING_OFFER_LIST_ITEMS } from './mockOffersData';

export interface OffersApi {
  create(dto: CreateOfferRequestDto): Promise<OfferDetailsDto>;
  getById(publicId: string): Promise<OfferDetailsDto>;
  getMyOffers(page?: number, pageSize?: number): Promise<OfferListItemDtoPagedResult>;
  getIncomingOffers(page?: number, pageSize?: number): Promise<OfferListItemDtoPagedResult>;
  counter(publicId: string, dto: CounterOfferRequestDto): Promise<OfferDetailsDto>;
  accept(publicId: string): Promise<OfferDetailsDto>;
  reject(publicId: string): Promise<OfferDetailsDto>;
  withdraw(publicId: string, rowVersion?: string): Promise<OfferDetailsDto>;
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

  async withdraw(publicId, rowVersion) {
    const response = await apiClient.put<OfferDetailsDto>(`/api/Offers/${publicId}/withdraw`, {
      rowVersion: rowVersion ?? null,
    });
    return response.data;
  },
};

export const mockOffersApi: OffersApi = {
  async create(dto) {
    const newOffer: OfferDetailsDto = {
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
        status: 'Available',
      },
      history: [
        {
          actorFullName: 'Current User',
          actorRole: 'Seeker',
          actionType: 'Submitted',
          price: dto.initialPrice,
          roundNumber: 1,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    MOCK_OFFERS.unshift(newOffer);
    return newOffer;
  },

  async getById(publicId) {
    const found = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!found) throw new Error(`Offer not found: ${publicId}`);
    return JSON.parse(JSON.stringify(found));
  },

  async getMyOffers(page = 1, pageSize = 10) {
    const totalCount = MOCK_OFFER_LIST_ITEMS.length;
    const totalPages = Math.ceil(totalCount / pageSize);
    const items = MOCK_OFFER_LIST_ITEMS.slice((page - 1) * pageSize, page * pageSize);
    return { items, page, pageSize, totalCount, totalPages };
  },

  async getIncomingOffers(page = 1, pageSize = 10) {
    const totalCount = MOCK_INCOMING_OFFER_LIST_ITEMS.length;
    const totalPages = Math.ceil(totalCount / pageSize);
    const items = MOCK_INCOMING_OFFER_LIST_ITEMS.slice((page - 1) * pageSize, page * pageSize);
    return { items, page, pageSize, totalCount, totalPages };
  },

  async counter(publicId, dto) {
    const offer = await mockOffersApi.getById(publicId);
    offer.status = 'Countered';
    offer.roundNumber = 2;
    offer.latestPrice = dto.counterPrice;
    offer.updatedAt = new Date().toISOString();
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Owner',
      actorRole: 'Owner',
      actionType: 'Countered',
      price: dto.counterPrice,
      roundNumber: 2,
      createdAt: new Date().toISOString(),
    });
    return offer;
  },

  async accept(publicId) {
    const offer = await mockOffersApi.getById(publicId);
    offer.status = 'Accepted';
    offer.updatedAt = new Date().toISOString();
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Current User',
      actorRole: 'Seeker',
      actionType: 'Accepted',
      price: offer.latestPrice,
      roundNumber: offer.roundNumber ?? 1,
      createdAt: new Date().toISOString(),
    });
    if (offer.property) {
      offer.property.status = 'Sold';
    }
    return offer;
  },

  async reject(publicId) {
    const offer = await mockOffersApi.getById(publicId);
    offer.status = 'Rejected';
    offer.updatedAt = new Date().toISOString();
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Current User',
      actorRole: 'Seeker',
      actionType: 'Rejected',
      price: offer.latestPrice,
      roundNumber: offer.roundNumber ?? 1,
      createdAt: new Date().toISOString(),
    });
    return offer;
  },

  async withdraw(publicId) {
    return mockOffersApi.reject(publicId);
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
    try {
      return await httpOffersApi.getById(id);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockOffersApi.getById(id);
      throw err;
    }
  },

  async getMyOffers(page, size) {
    if (apiFlags.useMockOffers) return mockOffersApi.getMyOffers(page, size);
    try {
      return await httpOffersApi.getMyOffers(page, size);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockOffersApi.getMyOffers(page, size);
      throw err;
    }
  },

  async getIncomingOffers(page, size) {
    if (apiFlags.useMockOffers) return mockOffersApi.getIncomingOffers(page, size);
    try {
      return await httpOffersApi.getIncomingOffers(page, size);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockOffersApi.getIncomingOffers(page, size);
      throw err;
    }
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

  async withdraw(id, rowVersion) {
    if (apiFlags.useMockOffers) return mockOffersApi.withdraw(id);
    return httpOffersApi.withdraw(id, rowVersion);
  },
};
