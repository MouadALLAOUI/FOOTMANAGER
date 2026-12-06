import { persistentStorage } from '@/services/storage/persistent-storage';

const ONBOARDING_SEEN_KEY = 'onboarding.seen';

// True once the guest has finished or skipped the intro slides.
export function isOnboardingSeen(): boolean {
  return persistentStorage.getString(ONBOARDING_SEEN_KEY) === 'true';
}

export function markOnboardingSeen(): void {
  persistentStorage.setString(ONBOARDING_SEEN_KEY, 'true');
}
