import { useQuery } from '@tanstack/react-query';

import { get } from '@/api/client';

export type SubscriptionState = 'active' | 'pending' | 'past_due' | 'cancelled' | 'expired';

export interface MySubscription {
  id: number;
  status: SubscriptionState;
  ends_at: string | null;
  is_test?: boolean;
}

export interface MySubscriptionResponse {
  subscription: MySubscription | null;
  latest_subscription: MySubscription | null;
  plan: { name: string; slug: string } | null;
}

/** Read-only: the plan is bought and managed on the website; the app only shows it. */
export function useMySubscription() {
  return useQuery({
    queryKey: ['me', 'subscription'],
    queryFn: () => get<MySubscriptionResponse>('/me/subscription'),
  });
}
