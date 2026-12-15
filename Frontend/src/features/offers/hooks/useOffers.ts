import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { offersApi } from '../api/offersApi';
import type {
  CounterOfferRequestDto,
  CreateOfferRequestDto,
  OfferHandoffRequestDto,
  OfferStatus,
  PropertyDetailsDto,
} from '@/shared/api/types';
import { propertyKeys } from '@/features/properties/hooks/useProperties';

export const offerKeys = {
  all: ['offers'] as const,
  mine: (page?: number, pageSize?: number, status?: OfferStatus) =>
    [...offerKeys.all, 'mine', { page, pageSize, status }] as const,
  incoming: (page?: number, pageSize?: number, status?: OfferStatus) =>
    [...offerKeys.all, 'incoming', { page, pageSize, status }] as const,
  activeForProperty: (propertyPublicId?: string) =>
    [...offerKeys.all, 'active-for-property', propertyPublicId] as const,
  detail: (id?: string) => [...offerKeys.all, 'detail', id] as const,
};

export function useMyOffers(page = 1, pageSize = 10, status?: OfferStatus) {
  return useQuery({
    queryKey: offerKeys.mine(page, pageSize, status),
    queryFn: () => offersApi.getMyOffers(page, pageSize, status),
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useIncomingOffers(page = 1, pageSize = 10, status?: OfferStatus) {
  return useQuery({
    queryKey: offerKeys.incoming(page, pageSize, status),
    queryFn: () => offersApi.getIncomingOffers(page, pageSize, status),
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useActiveOfferForProperty(propertyPublicId?: string, enabled = true) {
  return useQuery({
    queryKey: offerKeys.activeForProperty(propertyPublicId),
    queryFn: async () => {
      if (!propertyPublicId) return null;
      const [pendingRes, counteredRes] = await Promise.all([
        offersApi.getMyOffers(1, 50, 'Pending'),
        offersApi.getMyOffers(1, 50, 'Countered'),
      ]);
      const activeItems = [...(pendingRes.items ?? []), ...(counteredRes.items ?? [])];
      return activeItems.find((o) => o.property?.publicId === propertyPublicId) ?? null;
    },
    enabled: enabled && !!propertyPublicId,
  });
}

export function useOffer(publicId?: string) {
  return useQuery({
    queryKey: offerKeys.detail(publicId),
    queryFn: () => {
      if (!publicId) throw new Error('Offer publicId is required');
      return offersApi.getById(publicId);
    },
    enabled: !!publicId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'Pending' || status === 'Countered' ? 15000 : false;
    },
  });
}

export function useCreateOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateOfferRequestDto) => offersApi.create(dto),
    onSuccess: (createdOffer) => {
      if (createdOffer?.publicId) {
        queryClient.setQueryData(offerKeys.detail(createdOffer.publicId), createdOffer);
      }
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export type AcceptOfferInput = string | { publicId: string; handoff?: OfferHandoffRequestDto };

export function useAcceptOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AcceptOfferInput) =>
      typeof input === 'string'
        ? offersApi.accept(input)
        : offersApi.accept(input.publicId, input.handoff),
    onSuccess: (updatedOffer, input) => {
      const publicId = typeof input === 'string' ? input : input.publicId;
      queryClient.setQueryData(offerKeys.detail(publicId), updatedOffer);
      const propId = updatedOffer?.property?.publicId;
      if (propId) {
        queryClient.setQueryData<PropertyDetailsDto | undefined>(
          propertyKeys.detail(propId),
          (old) => (old ? { ...old, status: updatedOffer.property?.status ?? 'Sold' } : old)
        );
      }
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateOfferHandoff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, dto }: { publicId: string; dto: OfferHandoffRequestDto }) =>
      offersApi.updateHandoff(publicId, dto),
    onSuccess: (updatedOffer, { publicId }) => {
      queryClient.setQueryData(offerKeys.detail(publicId), updatedOffer);
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
    },
  });
}

export function useRejectOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publicId: string) => offersApi.reject(publicId),
    onSuccess: (updatedOffer, publicId) => {
      queryClient.setQueryData(offerKeys.detail(publicId), updatedOffer);
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useWithdrawOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, rowVersion }: { publicId: string; rowVersion?: string }) =>
      offersApi.withdraw(publicId, rowVersion),
    onSuccess: (updatedOffer, { publicId }) => {
      queryClient.setQueryData(offerKeys.detail(publicId), updatedOffer);
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCounterOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, dto }: { publicId: string; dto: CounterOfferRequestDto }) =>
      offersApi.counter(publicId, dto),
    onSuccess: (updatedOffer, { publicId }) => {
      queryClient.setQueryData(offerKeys.detail(publicId), updatedOffer);
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
