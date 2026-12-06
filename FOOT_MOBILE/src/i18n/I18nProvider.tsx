import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nManager, Platform, View } from 'react-native';

import { STORAGE_KEYS } from '@/services/storage/keys';
import { persistentStorage } from '@/services/storage/persistent-storage';
import type { SupportedLocale } from '@/types';
import { formatDate as canonicalFormatDate, formatNumber as canonicalFormatNumber, formatRelativeTime as canonicalFormatRelativeTime } from '@/utils/format';

import { setActiveLocale } from './tr';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

type Direction = 'ltr' | 'rtl';

const dictionaries: Record<SupportedLocale, Record<string, string>> = {
  ar,
  en,
  fr,
};

const AVAILABLE: SupportedLocale[] = ['ar', 'en', 'fr'];

function getStoredLocale(): SupportedLocale | null {
  const raw = persistentStorage.getString(STORAGE_KEYS.locale);
  return AVAILABLE.find((locale) => locale === raw) ?? null;
}

function applyRTL(locale: SupportedLocale): void {
  const shouldBeRTL = locale === 'ar';
  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = shouldBeRTL ? 'rtl' : 'ltr';
      document.documentElement.lang = locale;
    }
    return;
  }
  if (I18nManager.isRTL !== shouldBeRTL) {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(shouldBeRTL);
  }
}

interface I18nContextValue {
  locale: SupportedLocale;
  direction: Direction;
  isRTL: boolean;
  t: (key: string, fallback?: string) => string;
  setLocale: (locale: SupportedLocale) => void;
  formatDate: (value: string | Date, opts?: Intl.DateTimeFormatOptions) => string;
  formatRelativeTime: (value: string | Date) => string;
  formatNumber: (value: number, opts?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [locale, setLocaleState] = useState<SupportedLocale>('ar');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = getStoredLocale();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocaleState(stored);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    applyRTL(locale);
  }, [locale, hydrated]);

  const setLocale = useCallback((next: SupportedLocale) => {
    persistentStorage.setString(STORAGE_KEYS.locale, next);
    applyRTL(next);
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const dict = dictionaries[locale];
      return dict[key] ?? fallback ?? key;
    },
    [locale],
  );

  const formatDate = useCallback(
    (value: string | Date, opts?: Intl.DateTimeFormatOptions): string =>
      canonicalFormatDate(value, locale, opts),
    [locale],
  );

  const formatRelativeTime = useCallback(
    (value: string | Date): string => canonicalFormatRelativeTime(value, locale),
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, opts?: Intl.NumberFormatOptions): string =>
      canonicalFormatNumber(value, locale, opts),
    [locale],
  );

  // Set before the children render; the keyed View below remounts them so every label is re-read.
  setActiveLocale(locale);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      direction: locale === 'ar' ? 'rtl' : 'ltr',
      isRTL: locale === 'ar',
      t,
      setLocale,
      formatDate,
      formatRelativeTime,
      formatNumber,
    }),
    [locale, t, setLocale, formatDate, formatRelativeTime, formatNumber],
  );

  return (
    <I18nContext.Provider value={value}>
      {/* Web takes direction from <html dir> (applyRTL); the style prop is native only. */}
      <View key={locale} style={Platform.OS === 'web' ? { flex: 1 } : { flex: 1, direction: value.direction }}>{children}</View>
    </I18nContext.Provider>
  );
}

const fallbackI18nValue: I18nContextValue = {
  locale: 'ar',
  direction: 'rtl',
  isRTL: true,
  t: (key: string, fallback?: string): string => dictionaries.ar[key] ?? fallback ?? key,
  setLocale: () => {},
  formatDate: (value: string | Date): string => String(value),
  formatRelativeTime: (value: string | Date): string => String(value),
  formatNumber: (value: number): string => String(value),
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  return ctx ?? fallbackI18nValue;
}

export function useTranslation(): I18nContextValue {
  return useI18n();
}
