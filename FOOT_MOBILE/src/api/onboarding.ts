import { useQuery } from '@tanstack/react-query';

import { get } from '@/api/client';

// GET /manager/onboarding/status (Manager/OnboardingController). Open to managers still awaiting approval.
export interface OnboardingStatus {
  is_completed?: boolean;
  team?: { name?: string | null; city?: string | null; category?: string | null };
  presets?: { id: number; name: string; image_url: string | null }[];
  stadiums?: { id: number; name: string; price_per_team?: number | string | null }[];
}

export function useOnboardingStatus() {
  return useQuery({
    queryKey: ['manager', 'onboarding'],
    queryFn: () => get<OnboardingStatus>('/manager/onboarding/status'),
  });
}
