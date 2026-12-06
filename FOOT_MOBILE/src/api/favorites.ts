import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { del, get, post } from '@/api/client';

export type FavoriteType = 'stadium' | 'team' | 'player' | 'match';

export interface FavoriteItem {
  id: number;
  favoritable: { type: string; id: number; name?: string | null; city?: string | null; image_url?: string | null } | null;
}

export function useFavorites(type?: FavoriteType) {
  return useQuery({
    queryKey: ['favorites', type ?? 'all'],
    queryFn: () => get<{ data: FavoriteItem[] }>('/v1/social/favorites', { params: { type } }),
  });
}

export function useIsFavorite(type: FavoriteType, id: number, enabled = true) {
  return useQuery({
    queryKey: ['favorites', 'status', type, id],
    enabled,
    queryFn: () => get<{ is_favorite: boolean }>('/v1/social/favorites/status', { params: { target_type: type, target_id: id } }),
  });
}

export function useToggleFavorite(type: FavoriteType, id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (makeFavorite: boolean) =>
      makeFavorite ? post('/v1/social/favorites', { target_type: type, target_id: id }) : del(`/v1/social/favorites/${type}/${id}`),
    onSuccess: (_d, makeFavorite) => {
      qc.setQueryData(['favorites', 'status', type, id], { is_favorite: makeFavorite });
      void qc.invalidateQueries({ queryKey: ['favorites'], predicate: (q) => q.queryKey[1] !== 'status' });
    },
  });
}
