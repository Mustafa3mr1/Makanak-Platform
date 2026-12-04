import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  PropertyDetailsDto,
  PropertyImageItemDto,
  PropertyListItemDtoPagedResult,
  PropertySearchParams,
  CreatePropertyRequestDto,
  UpdatePropertyRequestDto,
} from '@/shared/api/types';
import { MOCK_PROPERTIES, MOCK_PROPERTY_LIST_ITEMS } from './mockData';

export interface PropertiesApi {
  list(params?: PropertySearchParams): Promise<PropertyListItemDtoPagedResult>;
  getById(publicId: string): Promise<PropertyDetailsDto>;
  create(dto: CreatePropertyRequestDto): Promise<PropertyDetailsDto>;
  update(publicId: string, dto: UpdatePropertyRequestDto): Promise<PropertyDetailsDto>;
  delete(publicId: string): Promise<void>;
  getMyProperties(page?: number, pageSize?: number): Promise<PropertyListItemDtoPagedResult>;
  uploadImages(publicId: string, files: File[]): Promise<PropertyImageItemDto[]>;
  setPrimaryImage(publicId: string, imageId: string): Promise<PropertyImageItemDto>;
  deleteImage(publicId: string, imageId: string): Promise<void>;
}

export const httpPropertiesApi: PropertiesApi = {
  async list(params) {
    const response = await apiClient.get<PropertyListItemDtoPagedResult>('/api/Properties', {
      params,
      paramsSerializer: { indexes: null},
    });
    return response.data;
  },

  async getById(publicId: string) {
    const response = await apiClient.get<PropertyDetailsDto>(`/api/Properties/${publicId}`);
    return response.data;
  },

  async create(dto) {
    const response = await apiClient.post<PropertyDetailsDto>('/api/Properties', dto);
    return response.data;
  },

  async update(publicId, dto) {
    const response = await apiClient.put<PropertyDetailsDto>(`/api/Properties/${publicId}`, dto);
    return response.data;
  },

  async delete(publicId) {
    await apiClient.delete(`/api/Properties/${publicId}`);
  },

  async getMyProperties(page = 1, pageSize = 50) {
    const response = await apiClient.get<PropertyListItemDtoPagedResult>('/api/Properties/mine', {
      params: { Page: page, PageSize: pageSize },
    });
    return response.data;
  },

async uploadImages(publicId, files) {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append('files', file);
  });

  console.log('Uploading images:', files.length);
  console.log('Property ID:', publicId);

  const response = await apiClient.post<PropertyImageItemDto[]>(
    `/api/Properties/${publicId}/images`,
    formData
  );

  console.log('Upload response:', response.data);

  return response.data;
},

  async setPrimaryImage(publicId, imageId) {
    const response = await apiClient.put<PropertyImageItemDto>(
      `/api/Properties/${publicId}/images/${imageId}/primary`
    );
    return response.data;
  },

  async deleteImage(publicId, imageId) {
    await apiClient.delete(`/api/Properties/${publicId}/images/${imageId}`);
  },
};

const paginate = <T,>(items: T[], page = 1, pageSize = 12) => {
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    totalCount,
    totalPages,
  };
};

export const mockPropertiesApi: PropertiesApi = {
  async list(params) {
    let items = [...MOCK_PROPERTY_LIST_ITEMS];

    if (params?.Q) {
      const q = params.Q.toLowerCase();
      items = items.filter(
        (p) => p.title?.toLowerCase().includes(q) || p.city?.toLowerCase().includes(q)
      );
    }

    if (params?.City && params.City !== 'All') {
      items = items.filter((p) => p.city?.toLowerCase() === params.City?.toLowerCase());
    }

    if (params?.ListingType) {
      items = items.filter((p) => p.listingType === params.ListingType);
    }

    if (params?.PropertyType && params.PropertyType.length > 0) {
      items = items.filter((p) => p.propertyType && params.PropertyType!.includes(p.propertyType));
    }

    if (params?.MinPrice != null) {
      items = items.filter((p) => (p.price ?? 0) >= params.MinPrice!);
    }

    if (params?.MaxPrice != null) {
      items = items.filter((p) => (p.price ?? 0) <= params.MaxPrice!);
    }

    if (params?.Sort === 'priceAsc') {
      items.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (params?.Sort === 'priceDesc') {
      items.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    } else {
      items.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
    }

    return paginate(items, params?.Page ?? 1, params?.PageSize ?? 9);
  },

  async getById(publicId: string) {
    const found = MOCK_PROPERTIES.find((p) => p.publicId === publicId);
    if (!found) {
      throw new Error(`Property not found: ${publicId}`);
    }
    return found;
  },

  async create(dto) {
    const newProp: PropertyDetailsDto = {
      publicId: `mock-${Date.now()}`,
      ...dto,
      status: 'Available',
      createdAt: new Date().toISOString(),
      primaryImageUrl: 'https://placehold.co/800x600?text=Property',
      images: [],
      features: dto.features ?? [],
    };
    return newProp;
  },

  async update(publicId, dto) {
    const existing = await mockPropertiesApi.getById(publicId);
    return { ...existing, ...dto };
  },

  async delete() {},

  async getMyProperties(page = 1, pageSize = 50) {
    return paginate(MOCK_PROPERTY_LIST_ITEMS.slice(0, 2), page, pageSize);
  },

  async uploadImages(_publicId, files) {
    return files.map((file, index) => ({
      publicId: `mock-img-${Date.now()}-${index}`,
      url: `https://placehold.co/800x600?text=${encodeURIComponent(file.name)}`,
      isPrimary: index === 0,
    }));
  },

  async setPrimaryImage(_publicId, imageId) {
    return {
      publicId: imageId,
      url: 'https://placehold.co/800x600?text=Primary',
      isPrimary: true,
    };
  },

  async deleteImage() {},
};

// Resilient wrapper: uses mock if flag is active OR gracefully falls back if network error in dev
export const propertiesApi: PropertiesApi = {
  async list(params) {
    if (apiFlags.useMockProperties) {
      return mockPropertiesApi.list(params);
    }
    try {
      return await httpPropertiesApi.list(params);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) {
        return mockPropertiesApi.list(params);
      }
      throw err;
    }
  },

  async getById(publicId) {
    if (apiFlags.useMockProperties) {
      return mockPropertiesApi.getById(publicId);
    }
    try {
      return await httpPropertiesApi.getById(publicId);
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error?.status === 0 || error?.status === 404) {
        return mockPropertiesApi.getById(publicId);
      }
      throw err;
    }
  },

  async create(dto) {
    return apiFlags.useMockProperties ? mockPropertiesApi.create(dto) : httpPropertiesApi.create(dto);
  },

  async update(publicId, dto) {
    return apiFlags.useMockProperties ? mockPropertiesApi.update(publicId, dto) : httpPropertiesApi.update(publicId, dto);
  },

  async delete(publicId) {
    return apiFlags.useMockProperties ? mockPropertiesApi.delete(publicId) : httpPropertiesApi.delete(publicId);
  },

  async getMyProperties(page, pageSize) {
    return apiFlags.useMockProperties
      ? mockPropertiesApi.getMyProperties(page, pageSize)
      : httpPropertiesApi.getMyProperties(page, pageSize);
  },

  async uploadImages(publicId, files) {
    return apiFlags.useMockProperties
      ? mockPropertiesApi.uploadImages(publicId, files)
      : httpPropertiesApi.uploadImages(publicId, files);
  },

  async setPrimaryImage(publicId, imageId) {
    return apiFlags.useMockProperties
      ? mockPropertiesApi.setPrimaryImage(publicId, imageId)
      : httpPropertiesApi.setPrimaryImage(publicId, imageId);
  },

  async deleteImage(publicId, imageId) {
    return apiFlags.useMockProperties
      ? mockPropertiesApi.deleteImage(publicId, imageId)
      : httpPropertiesApi.deleteImage(publicId, imageId);
  },
};
