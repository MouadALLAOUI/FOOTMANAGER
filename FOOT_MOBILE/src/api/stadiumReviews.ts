import { useMutation, useQueryClient } from '@tanstack/react-query';

import { post } from '@/api/client';

export interface StadiumReviewPayload {
  overall_rating: number;
  comment?: string;
}

/** One review per booking, written by the manager who made it. */
export function useReviewStadium(stadiumId: number | string, bookingId: number | string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: StadiumReviewPayload) => post(`/v1/stadiums/${stadiumId}/reviews/${bookingId}`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['stadiums'] });
    },
  });
}
