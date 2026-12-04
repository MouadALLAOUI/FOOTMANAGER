// Pure rules for the pitch booking page. No imports, so it can be checked with plain node.

export const BOOKING_MINUTES = 60;

export interface DaySlot {
  start: string;
  end: string;
  status: string;
  booking?: {
    booking_type?: string;
    team?: { name?: string | null } | null;
  } | null;
  fixture?: {
    home_team?: { name?: string | null } | null;
    away_team?: { name?: string | null } | null;
  } | null;
}

const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const toTime = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const endOf = (start: string): string => toTime(toMinutes(start) + BOOKING_MINUTES);

// Local calendar date as YYYY-MM-DD (not UTC, so it is the day the user sees).
export const isoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Start times that can hold a full hour: the whole hour is covered by available slots,
// it has not already begun, and it ends the same day (the server takes no 24:00).
export function bookableStarts(slots: DaySlot[], date: string, now: Date): string[] {
  const open = slots
    .filter((s) => s.status === 'available')
    .map((s) => ({ from: toMinutes(s.start), to: toMinutes(s.end) }))
    .sort((a, b) => a.from - b.from);
  const today = isoDate(now);
  if (date < today) return [];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  return open
    .filter(({ from }) => {
      const end = from + BOOKING_MINUTES;
      if (end >= 24 * 60) return false;
      if (date === today && from <= nowMinutes) return false;
      let covered = from;
      for (const slot of open) {
        if (slot.from <= covered && slot.to > covered) covered = slot.to;
      }
      return covered >= end;
    })
    .map(({ from }) => toTime(from));
}

export interface Reservation {
  start: string;
  end: string;
  team: string | null;
}

// What other people may see: times and team names only. The endpoint also returns the
// booker's name, guest names and a reason sentence containing them; none of that is read here.
// Private bookings are left out; their hours are simply not offered.
export function reservations(slots: DaySlot[]): Reservation[] {
  const list: Reservation[] = [];
  for (const slot of [...slots].sort((a, b) => a.start.localeCompare(b.start))) {
    if (slot.status !== 'booked' || slot.booking?.booking_type === 'private') continue;
    const match = [slot.fixture?.home_team?.name, slot.fixture?.away_team?.name].filter(Boolean).join(' - ');
    const team = match || slot.booking?.team?.name || null;
    const start = slot.start.slice(0, 5);
    const end = slot.end.slice(0, 5);
    const last = list[list.length - 1];
    // One booking can cover several grid slots; show it once.
    if (last && last.end === start && last.team === team && team) last.end = end;
    else list.push({ start, end, team });
  }
  return list;
}
