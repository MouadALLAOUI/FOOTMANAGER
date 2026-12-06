/**
 * The days offered for a match: a month starting today, or at the tournament's start when that is later.
 * A match already set earlier than that moves the start back to it.
 */
export function stripDays(chosen: string, tournamentStart: string | null | undefined, now: Date): Date[] {
  const at = (iso: string) => new Date(`${iso}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  let first = today;
  const start = tournamentStart ? at(tournamentStart.slice(0, 10)) : null;
  if (start && start > first) first = start;
  const picked = chosen ? at(chosen) : null;
  if (picked && picked < first) first = picked;
  return Array.from({ length: 30 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i, 12));
}

export interface ScheduleRow {
  /** heading the match sits under, e.g. the round */
  section: string;
  home: string;
  away: string;
  /** already formatted for people; null when not set yet */
  when: string | null;
  stadium?: string | null;
}

/** The timetable as plain text, ready to send to the teams. */
export function scheduleText(title: string, rows: ScheduleRow[], missing: string): string {
  const lines = [title];
  let section = '';
  for (const row of rows) {
    if (row.section !== section) {
      section = row.section;
      lines.push('', section);
    }
    lines.push(`${row.home} - ${row.away}`, [row.when ?? missing, row.stadium].filter(Boolean).join(' | '));
  }
  return lines.join('\n');
}

/** The same weekday seven days on, as YYYY-MM-DD. */
export function weekLater(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
}
