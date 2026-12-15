import React, { useEffect, useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/client';
import { propertiesApi } from '../api/propertiesApi';
import { usePropertyToolsStore } from '../store/propertyToolsStore';

export const SavedPropertyVisibilitySync: React.FC = () => {
  const favorites = usePropertyToolsStore((state) => state.favorites);
  const compareList = usePropertyToolsStore((state) => state.compareList);
  const removeFavorite = usePropertyToolsStore((state) => state.removeFavorite);
  const removeFromCompare = usePropertyToolsStore((state) => state.removeFromCompare);

  const publicIds = useMemo(
    () => [...new Set(
      [...favorites, ...compareList]
        .map((property) => property.publicId)
        .filter((publicId): publicId is string => typeof publicId === 'string' && publicId.length > 0)
    )],
    [favorites, compareList]
  );
  const queryResults = useQueries({
    queries: publicIds.map((publicId) => ({
      queryKey: ['properties', 'saved-visibility', publicId],
      queryFn: () => propertiesApi.getById(publicId),
      retry: false,
      staleTime: 0,
      refetchOnWindowFocus: true,
      refetchInterval: 30_000,
    })),
  });
  const unavailableIds = publicIds.filter((_, index) => {
    const error = queryResults[index]?.error;
    return error instanceof ApiError && error.status === 404;
  });
  const unavailableSignature = unavailableIds.join('|');

  useEffect(() => {
    unavailableSignature.split('|').filter(Boolean).forEach((publicId) => {
      removeFavorite(publicId);
      removeFromCompare(publicId);
    });
  }, [removeFavorite, removeFromCompare, unavailableSignature]);

  return null;
};
