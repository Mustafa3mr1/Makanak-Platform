import { useQuery } from '@tanstack/react-query';
import { propertiesApi } from '../api/propertiesApi';
import type { PropertySearchParams } from '@/shared/api/types';

export const propertyKeys = {
  all: ['properties'] as const,
  lists: () => [...propertyKeys.all, 'list'] as const,
  list: (params?: PropertySearchParams) => [...propertyKeys.lists(), params] as const,
  featured: () => [...propertyKeys.all, 'featured'] as const,
  details: () => [...propertyKeys.all, 'detail'] as const,
  detail: (id?: string) => [...propertyKeys.details(), id] as const,
};

export function useProperties(params?: PropertySearchParams) {
  return useQuery({
    queryKey: propertyKeys.list(params),
    queryFn: () => propertiesApi.list(params),
  });
}

export function useFeaturedProperties(limit = 3) {
  return useQuery({
    queryKey: propertyKeys.featured(),
    queryFn: async () => {
      const res = await propertiesApi.list({ Page: 1, PageSize: limit });
      return res.items || [];
    },
  });
}

export function useProperty(publicId?: string) {
  return useQuery({
    queryKey: propertyKeys.detail(publicId),
    queryFn: () => {
      if (!publicId) throw new Error('Property publicId is required');
      return propertiesApi.getById(publicId);
    },
    enabled: !!publicId,
  });
}
