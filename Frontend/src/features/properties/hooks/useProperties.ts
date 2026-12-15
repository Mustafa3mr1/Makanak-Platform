import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { propertiesApi } from '../api/propertiesApi';
import type {
  PropertySearchParams,
  CreatePropertyRequestDto,
  UpdatePropertyRequestDto,
} from '@/shared/api/types';

export const propertyKeys = {
  all: ['properties'] as const,
  lists: () => [...propertyKeys.all, 'list'] as const,
  list: (params?: PropertySearchParams) => [...propertyKeys.lists(), params] as const,
  cities: () => [...propertyKeys.all, 'cities'] as const,
  featured: (limit = 3) => [...propertyKeys.all, 'featured', limit] as const,
  mine: () => [...propertyKeys.all, 'mine'] as const,
  details: () => [...propertyKeys.all, 'detail'] as const,
  detail: (id?: string) => [...propertyKeys.details(), id] as const,
};

export function useCities() {
  return useQuery({
    queryKey: propertyKeys.cities(),
    queryFn: () => propertiesApi.getCities(),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useProperties(params?: PropertySearchParams) {
  return useQuery({
    queryKey: propertyKeys.list(params),
    queryFn: () => propertiesApi.list(params),
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useFeaturedProperties(limit = 3) {
  return useQuery({
    queryKey: propertyKeys.featured(limit),
    queryFn: async () => {
      const res = await propertiesApi.list({ Page: 1, PageSize: limit });
      return res.items || [];
    },
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useMyProperties() {
  return useQuery({
    queryKey: propertyKeys.mine(),
    queryFn: () => propertiesApi.getMyProperties(),
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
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
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useCreateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreatePropertyRequestDto) => propertiesApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, dto }: { publicId: string; dto: UpdatePropertyRequestDto }) =>
      propertiesApi.update(publicId, dto),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}

export function useDeleteProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publicId: string) => propertiesApi.delete(publicId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}

export function useReopenProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publicId: string) => propertiesApi.reopen(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUploadPropertyImages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, files }: { publicId: string; files: File[] }) =>
      propertiesApi.uploadImages(publicId, files),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}

export function useSetPrimaryPropertyImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, imageId }: { publicId: string; imageId: string }) =>
      propertiesApi.setPrimaryImage(publicId, imageId),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}

export function useDeletePropertyImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, imageId }: { publicId: string; imageId: string }) =>
      propertiesApi.deleteImage(publicId, imageId),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: propertyKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.cities() });
    },
  });
}
