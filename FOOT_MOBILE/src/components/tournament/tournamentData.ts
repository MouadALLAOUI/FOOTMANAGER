import type { PublicTournamentItem } from '@/api/publicTournaments';
import { tr } from '@/i18n/tr';

// Shared rules for the tournaments list, its cards and its filter sheet. Every value comes from the API.

export type StatusKey = 'all' | 'registration' | 'upcoming' | 'ongoing' | 'completed';
export type DateKey = 'any' | 'next30' | 'later';

export interface TournamentFilters {
  status: StatusKey;
  location: string | null;
  format: string | null;
  date: DateKey;
}

export const DEFAULT_FILTERS: TournamentFilters = { status: 'all', location: null, format: null, date: 'any' };

export const STATUS_OPTIONS: { key: StatusKey; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'registration', label: 'التسجيل مفتوح' },
  { key: 'upcoming', label: 'قادمة' },
  { key: 'ongoing', label: 'جارية' },
  { key: 'completed', label: 'منتهية' },
];

export const DATE_OPTIONS: { key: DateKey; label: string }[] = [
  { key: 'any', label: 'أي تاريخ' },
  { key: 'next30', label: 'خلال 30 يوماً' },
  { key: 'later', label: 'بعد 30 يوماً' },
];

// Only formats the backend accepts are labelled; a format not listed here is never offered.
export const FORMAT_LABELS: Record<string, string> = {
  league: 'دوري',
  groups_only: 'مجموعات فقط',
  groups_knockout: 'مجموعات ثم إقصاء',
  groups_double_round_robin_knockout: 'ذهاب وإياب ثم إقصاء',
  knockout_only: 'إقصاء مباشر',
};

export function formatDay(value: string): string {
  return new Date(value).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' });
}

// Local calendar date (YYYY-MM-DD), so "today" matches what the user sees.
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayIso(): string {
  return isoDate(new Date());
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

// Open for registration and not full.
export function isRegistrationOpen(t: PublicTournamentItem): boolean {
  return t.status === 'open_for_registration' && t.registration_open !== false && t.is_full !== true;
}

// Upcoming: registration closed (or not yet open) and the start is not past. Open registration has its own group.
export function isUpcoming(t: PublicTournamentItem, today: string): boolean {
  if (isRegistrationOpen(t)) return false;
  if (t.status !== 'open_for_registration' && t.status !== 'registration_closed') return false;
  return !t.start_date || t.start_date >= today;
}

export function matchesStatus(t: PublicTournamentItem, status: StatusKey, today: string): boolean {
  switch (status) {
    case 'all':
      return true;
    case 'registration':
      return isRegistrationOpen(t);
    case 'upcoming':
      return isUpcoming(t, today);
    case 'ongoing':
      return t.status === 'in_progress';
    case 'completed':
      return t.status === 'completed';
  }
}

export function matchesDate(t: PublicTournamentItem, date: DateKey, today: string): boolean {
  if (date === 'any') return true;
  if (!t.start_date) return false;
  const limit = addDaysIso(today, 30);
  if (date === 'next30') return t.start_date >= today && t.start_date <= limit;
  return t.start_date > limit;
}

export function activeFilterCount(f: TournamentFilters): number {
  return [f.status !== 'all', !!f.location, !!f.format, f.date !== 'any'].filter(Boolean).length;
}

// Registration label from the API's status and flags only. Null when there is nothing honest to show.
export function registrationLabel(t: PublicTournamentItem): string | null {
  if (t.status === 'completed') return tr('منتهية');
  if (t.status === 'in_progress') return tr('جارية');
  if (t.status === 'registration_closed') return tr('التسجيل مغلق');
  if (t.status === 'open_for_registration') {
    if (t.is_full === true) return tr('مكتمل العدد');
    if (t.registration_open === false) return tr('التسجيل مغلق');
    return tr('التسجيل مفتوح');
  }
  return null;
}

export function teamsLine(t: PublicTournamentItem): string | null {
  if (typeof t.registered_teams_count === 'number' && typeof t.teams_count === 'number') {
    return tr('{0} من {1} فرق', [t.registered_teams_count, t.teams_count]);
  }
  if (typeof t.teams_count === 'number') return tr('{0} فرق', [t.teams_count]);
  return null;
}

export function byStartAsc(a: PublicTournamentItem, b: PublicTournamentItem): number {
  return (a.start_date ?? '9999-12-31').localeCompare(b.start_date ?? '9999-12-31');
}

export function byRegistrationEndAsc(a: PublicTournamentItem, b: PublicTournamentItem): number {
  return (a.registration_end_at ?? '9999-12-31').localeCompare(b.registration_end_at ?? '9999-12-31');
}
