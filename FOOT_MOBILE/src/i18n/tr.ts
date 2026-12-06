import type { SupportedLocale } from '@/types';

import phrases from './phrases.json';

const table = phrases as Record<string, { en?: string; fr?: string }>;
let active: SupportedLocale = 'ar';

/** Set by I18nProvider on every render, before any child reads a phrase. */
export function setActiveLocale(locale: SupportedLocale): void {
  active = locale;
}

/**
 * Translates an Arabic source phrase. The Arabic text is its own key, so a phrase with no entry
 * (or a different language) shows the Arabic. {0}, {1}… are filled from `args`.
 */
export function tr(arabic: string, args?: readonly unknown[]): string {
  const text = active === 'ar' ? arabic : (table[arabic]?.[active] ?? arabic);
  return args ? text.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)] ?? '')) : text;
}

const ARABIC = /[\u0600-\u06FF]/;

/** For text rendered from data or constants: translates only strings that contain Arabic. */
export function trIfArabic(value: string): string {
  return active !== 'ar' && ARABIC.test(value) && table[value.trim()] ? tr(value.trim()) : value;
}
