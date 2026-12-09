import { apiClient, ApiError } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  CreateOfferRequestDto,
  CounterOfferRequestDto,
  OfferDetailsDto,
  OfferListItemDto,
  OfferListItemDtoPagedResult,
  OfferStatus,
} from '@/shared/api/types';
import { MOCK_OFFERS, MOCK_OFFER_LIST_ITEMS, MOCK_INCOMING_OFFER_LIST_ITEMS } from './mockOffersData';
import { MOCK_PROPERTIES, MOCK_PROPERTY_LIST_ITEMS } from '@/features/properties/api/mockData';

export interface OffersApi {
  create(dto: CreateOfferRequestDto): Promise<OfferDetailsDto>;
  getById(publicId: string): Promise<OfferDetailsDto>;
  getMyOffers(page?: number, pageSize?: number, status?: OfferStatus): Promise<OfferListItemDtoPagedResult>;
  getIncomingOffers(
    page?: number,
    pageSize?: number,
    status?: OfferStatus,
    propertyPublicId?: string
  ): Promise<OfferListItemDtoPagedResult>;
  counter(publicId: string, dto: CounterOfferRequestDto): Promise<OfferDetailsDto>;
  accept(publicId: string): Promise<OfferDetailsDto>;
  reject(publicId: string): Promise<OfferDetailsDto>;
  withdraw(publicId: string, rowVersion?: string): Promise<OfferDetailsDto>;
}

const toListItem = (offer: OfferDetailsDto): OfferListItemDto => ({
  publicId: offer.publicId,
  property: offer.property,
  counterparty: offer.counterparty,
  myOfferPrice: offer.myOfferPrice,
  latestPrice: offer.latestPrice,
  roundNumber: offer.roundNumber,
  status: offer.status,
  createdAt: offer.createdAt,
  updatedAt: offer.updatedAt,
});

const syncMockListItems = (offer: OfferDetailsDto) => {
  const updated = toListItem(offer);
  const myIdx = MOCK_OFFER_LIST_ITEMS.findIndex((o) => o.publicId === offer.publicId);
  if (myIdx >= 0) {
    MOCK_OFFER_LIST_ITEMS[myIdx] = { ...MOCK_OFFER_LIST_ITEMS[myIdx], ...updated };
  }
  const incIdx = MOCK_INCOMING_OFFER_LIST_ITEMS.findIndex((o) => o.publicId === offer.publicId);
  if (incIdx >= 0) {
    MOCK_INCOMING_OFFER_LIST_ITEMS[incIdx] = {
      ...MOCK_INCOMING_OFFER_LIST_ITEMS[incIdx],
      ...updated,
      counterparty: MOCK_INCOMING_OFFER_LIST_ITEMS[incIdx].counterparty,
    };
  }
};

export const httpOffersApi: OffersApi = {
  async create(dto) {
    const response = await apiClient.post<OfferDetailsDto>('/api/Offers', dto);
    return response.data;
  },

  async getById(publicId) {
    const response = await apiClient.get<OfferDetailsDto>(`/api/Offers/${publicId}`);
    return response.data;
  },

  async getMyOffers(page = 1, pageSize = 10, status) {
    const response = await apiClient.get<OfferListItemDtoPagedResult>('/api/Offers/mine', {
      params: { Page: page, PageSize: pageSize, ...(status ? { status } : {}) },
    });
    return response.data;
  },

  async getIncomingOffers(page = 1, pageSize = 10, status, propertyPublicId) {
    const response = await apiClient.get<OfferListItemDtoPagedResult>('/api/Offers/incoming', {
      params: {
        Page: page,
        PageSize: pageSize,
        ...(status ? { status } : {}),
        ...(propertyPublicId ? { propertyPublicId } : {}),
      },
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
    if (!dto.initialPrice || dto.initialPrice <= 0) {
      throw new ApiError(400, 'invalid_offer_operation', 'Initial offer price must be greater than zero.');
    }

    const prop = MOCK_PROPERTIES.find((p) => p.publicId === dto.propertyPublicId);
    if (prop && prop.status !== 'Available') {
      throw new ApiError(400, 'property_unavailable', 'This property is not available for offers.');
    }

    const duplicate = MOCK_OFFERS.find(
      (o) =>
        o.property?.publicId === dto.propertyPublicId &&
        (o.status === 'Pending' || o.status === 'Countered')
    );
    if (duplicate) {
      throw new ApiError(400, 'duplicate_active_offer', 'You already have an active offer on this property.');
    }

    const now = new Date().toISOString();
    const newOffer: OfferDetailsDto = {
      publicId: `mock-offer-${Date.now()}`,
      latestPrice: dto.initialPrice,
      myOfferPrice: dto.initialPrice,
      roundNumber: 1,
      status: 'Pending',
      createdAt: now,
      updatedAt: null,
      allowedActions: ['reject'],
      rowVersion: `MOCK-${Date.now()}`,
      property: {
        publicId: dto.propertyPublicId,
        title: prop?.title ?? 'Selected Property',
        city: prop?.city ?? 'Cairo',
        primaryImageUrl: prop?.primaryImageUrl ?? null,
        listingType: prop?.listingType ?? 'Sale',
        status: prop?.status ?? 'Available',
      },
      counterparty: {
        publicId: prop?.owner?.publicId ?? 'owner-1',
        fullName: prop?.owner?.fullName ?? 'Property Owner',
      },
      history: [
        {
          actorFullName: 'Current User',
          actorRole: 'Seeker',
          actionType: 'Submitted',
          price: dto.initialPrice,
          roundNumber: 1,
          createdAt: now,
        },
      ],
    };
    MOCK_OFFERS.unshift(newOffer);
    MOCK_OFFER_LIST_ITEMS.unshift(toListItem(newOffer));
    MOCK_INCOMING_OFFER_LIST_ITEMS.unshift({
      ...toListItem(newOffer),
      counterparty: { publicId: 'current-seeker', fullName: 'Current User (Seeker)' },
    });
    return JSON.parse(JSON.stringify(newOffer));
  },

  async getById(publicId) {
    const found = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!found) throw new Error(`Offer not found: ${publicId}`);
    return JSON.parse(JSON.stringify(found));
  },

  async getMyOffers(page = 1, pageSize = 10, status) {
    const filtered = status ? MOCK_OFFER_LIST_ITEMS.filter((o) => o.status === status) : MOCK_OFFER_LIST_ITEMS;
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);
    return { items: JSON.parse(JSON.stringify(items)), page, pageSize, totalCount, totalPages };
  },

  async getIncomingOffers(page = 1, pageSize = 10, status, propertyPublicId) {
    let filtered = MOCK_INCOMING_OFFER_LIST_ITEMS;
    if (status) filtered = filtered.filter((o) => o.status === status);
    if (propertyPublicId) filtered = filtered.filter((o) => o.property?.publicId === propertyPublicId);
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);
    return { items: JSON.parse(JSON.stringify(items)), page, pageSize, totalCount, totalPages };
  },

  async counter(publicId, dto) {
    const offer = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!offer) throw new Error(`Offer not found: ${publicId}`);
    if ((offer.roundNumber ?? 1) >= 2 || offer.status !== 'Pending') {
      throw new ApiError(400, 'negotiation_limit_exceeded', 'Negotiation round limit of 2 has been reached.');
    }
    if (!dto.counterPrice || dto.counterPrice <= 0) {
      throw new ApiError(400, 'invalid_offer_operation', 'Counter offer price must be greater than zero.');
    }
    if (offer.property?.status === 'Sold') {
      throw new ApiError(400, 'property_unavailable', 'Cannot counter an offer on a sold property.');
    }

    const now = new Date().toISOString();
    offer.status = 'Countered';
    offer.roundNumber = 2;
    offer.latestPrice = dto.counterPrice;
    offer.updatedAt = now;
    offer.allowedActions = ['accept', 'reject'];
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Owner',
      actorRole: 'Owner',
      actionType: 'Countered',
      price: dto.counterPrice,
      roundNumber: 2,
      createdAt: now,
    });
    syncMockListItems(offer);
    return JSON.parse(JSON.stringify(offer));
  },

  async accept(publicId) {
    const offer = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!offer) throw new Error(`Offer not found: ${publicId}`);
    if (offer.property?.status === 'Sold' || (offer.status !== 'Pending' && offer.status !== 'Countered')) {
      throw new ApiError(400, 'invalid_offer_operation', 'Offer cannot be accepted in its current state.');
    }

    const now = new Date().toISOString();
    offer.status = 'Accepted';
    offer.updatedAt = now;
    offer.allowedActions = [];
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Current User',
      actorRole: offer.roundNumber === 2 ? 'Seeker' : 'Owner',
      actionType: 'Accepted',
      price: offer.latestPrice,
      roundNumber: offer.roundNumber ?? 1,
      createdAt: now,
    });

    if (offer.property) {
      offer.property.status = 'Sold';
      const propId = offer.property.publicId;
      // Update mock property stores and reject competing offers on the same property
      const mockProp = MOCK_PROPERTIES.find((p) => p.publicId === propId);
      if (mockProp) mockProp.status = 'Sold';
      const mockListProp = MOCK_PROPERTY_LIST_ITEMS.find((p) => p.publicId === propId);
      if (mockListProp) mockListProp.status = 'Sold';

      MOCK_OFFERS.forEach((other) => {
        if (
          other.publicId !== offer.publicId &&
          other.property?.publicId === propId &&
          (other.status === 'Pending' || other.status === 'Countered')
        ) {
          other.status = 'Rejected';
          other.updatedAt = now;
          other.allowedActions = [];
          other.property = { ...other.property, status: 'Sold' };
          other.history = other.history || [];
          other.history.push({
            actorFullName: 'System',
            actorRole: 'Owner',
            actionType: 'Rejected',
            price: other.latestPrice,
            roundNumber: other.roundNumber ?? 1,
            createdAt: now,
          });
          syncMockListItems(other);
        } else if (other.property?.publicId === propId) {
          other.property = { ...other.property, status: 'Sold' };
          syncMockListItems(other);
        }
      });
    }

    syncMockListItems(offer);
    return JSON.parse(JSON.stringify(offer));
  },

  async reject(publicId) {
    const offer = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!offer) throw new Error(`Offer not found: ${publicId}`);
    if (offer.status === 'Accepted') {
      throw new ApiError(400, 'invalid_offer_operation', 'Cannot reject an offer that has already been accepted.');
    }

    const now = new Date().toISOString();
    offer.status = 'Rejected';
    offer.updatedAt = now;
    offer.allowedActions = [];
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Current User',
      actorRole: offer.roundNumber === 2 ? 'Seeker' : 'Owner',
      actionType: 'Rejected',
      price: offer.latestPrice,
      roundNumber: offer.roundNumber ?? 1,
      createdAt: now,
    });
    syncMockListItems(offer);
    return JSON.parse(JSON.stringify(offer));
  },

  async withdraw(publicId) {
    const offer = MOCK_OFFERS.find((o) => o.publicId === publicId);
    if (!offer) throw new Error(`Offer not found: ${publicId}`);
    if (offer.status === 'Accepted') {
      throw new ApiError(400, 'invalid_offer_operation', 'Cannot withdraw an offer that has already been accepted.');
    }

    const now = new Date().toISOString();
    offer.status = 'Rejected';
    offer.updatedAt = now;
    offer.allowedActions = [];
    offer.history = offer.history || [];
    offer.history.push({
      actorFullName: 'Current User',
      actorRole: 'Seeker',
      actionType: 'Rejected',
      price: offer.latestPrice,
      roundNumber: offer.roundNumber ?? 1,
      createdAt: now,
    });
    syncMockListItems(offer);
    return JSON.parse(JSON.stringify(offer));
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

  async getMyOffers(page, size, status) {
    if (apiFlags.useMockOffers) return mockOffersApi.getMyOffers(page, size, status);
    try {
      return await httpOffersApi.getMyOffers(page, size, status);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) return mockOffersApi.getMyOffers(page, size, status);
      throw err;
    }
  },

  async getIncomingOffers(page, size, status, propertyPublicId) {
    if (apiFlags.useMockOffers) return mockOffersApi.getIncomingOffers(page, size, status, propertyPublicId);
    try {
      return await httpOffersApi.getIncomingOffers(page, size, status, propertyPublicId);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) {
        return mockOffersApi.getIncomingOffers(page, size, status, propertyPublicId);
      }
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
