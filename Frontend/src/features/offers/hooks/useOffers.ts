import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { offersApi } from '../api/offersApi';
import type { CounterOfferRequestDto } from '@/shared/api/types';
import { propertyKeys } from '@/features/properties/hooks/useProperties';

export const offerKeys = {
  all: ['offers'] as const,
  mine: (page?: number, pageSize?: number) => [...offerKeys.all, 'mine', { page, pageSize }] as const,
  incoming: (page?: number, pageSize?: number) => [...offerKeys.all, 'incoming', { page, pageSize }] as const,
  detail: (id?: string) => [...offerKeys.all, 'detail', id] as const,
};

export function useMyOffers(page = 1, pageSize = 10) {
  return useQuery({
    queryKey: offerKeys.mine(page, pageSize),
    queryFn: () => offersApi.getMyOffers(page, pageSize),
  });
}

export function useIncomingOffers(page = 1, pageSize = 10) {
  return useQuery({
    queryKey: offerKeys.incoming(page, pageSize),
    queryFn: () => offersApi.getIncomingOffers(page, pageSize),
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
  });
}

export function useAcceptOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publicId: string) => offersApi.accept(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
    },
  });
}

export function useRejectOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publicId: string) => offersApi.reject(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
    },
  });
}

export function useWithdrawOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, rowVersion }: { publicId: string; rowVersion?: string }) =>
      offersApi.withdraw(publicId, rowVersion),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
    },
  });
}

export function useCounterOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, dto }: { publicId: string; dto: CounterOfferRequestDto }) =>
      offersApi.counter(publicId, dto),
    onSuccess: (_, { publicId }) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
    },
  });
}
