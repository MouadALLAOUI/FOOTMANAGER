export type Half = 'first' | 'second';

/** The server stores minutes within a half; people say match minutes (47' or 90+2). */
export function toEventTime(matchMinute: number, half: Half, halfLength: number): { minute: number; added_time: number } | null {
  const inHalf = matchMinute - (half === 'second' ? halfLength : 0);
  // 30 is the server's limit on added time
  if (!Number.isInteger(matchMinute) || inHalf < 0 || inHalf > halfLength + 30) return null;
  return { minute: Math.min(inHalf, halfLength), added_time: Math.max(inHalf - halfLength, 0) };
}

export function eventClock(
  event: { minute?: number | null; added_time?: number | null; half?: string | null },
  halfLength: number,
): string {
  if (event.minute == null) return '';
  const minute = event.minute + (event.half === 'second' ? halfLength : 0);
  return `${minute}${event.added_time ? `+${event.added_time}` : ''}'`;
}

/** Group and league matches may end level; a knockout match may not. */
export function needsPenalties(stage: string | null | undefined, home: number, away: number): boolean {
  return !!stage && stage !== 'group' && home === away;
}

/** "أحمد 10، سعيد" -> [{name: 'أحمد', number: 10}, {name: 'سعيد'}] */
export function parsePlayers(text: string): { name: string; number?: number }[] {
  return text
    .split(/[,،\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const found = part.match(/^(.*\S)\s+(\d{1,2})$/);
      return found ? { name: found[1], number: Number(found[2]) } : { name: part };
    });
}

/** A stopped clock reads the moment it was stopped. */
export function clockNow(match: { clock_paused_at?: string | null }, now: number): number {
  const paused = Date.parse(match.clock_paused_at ?? '');
  return Number.isFinite(paused) ? paused : now;
}

/** Where the match clock is now, in the server's per-half terms; null when nothing can be recorded. */
export function liveMinute(
  match: {
    status?: string | null;
    half_duration_minutes?: number | null;
    kicked_off_at?: string | null;
    started_at?: string | null;
    second_half_started_at?: string | null;
    clock_paused_at?: string | null;
  },
  now: number,
): { half: Half; minute: number; added_time: number } | null {
  const halfLength = match.half_duration_minutes || 45;
  const status = match.status ?? '';
  if (status === 'extra_time' || status === 'penalties') return { half: 'second', minute: halfLength, added_time: 0 };
  const second = status === 'second_half';
  if (!second && status !== 'first_half' && status !== 'kickoff') return null;
  const since = Date.parse((second ? match.second_half_started_at : match.kicked_off_at || match.started_at) ?? '');
  // a phone clock behind the server must not give minute 0 or less
  const raw = Number.isFinite(since) ? Math.max(1, Math.floor((clockNow(match, now) - since) / 60000) + 1) : 1;
  return { half: second ? 'second' : 'first', minute: Math.min(raw, halfLength), added_time: Math.min(Math.max(raw - halfLength, 0), 30) };
}

interface TimedEvent {
  type: string;
  punishment?: string | null;
  minute?: number | null;
  added_time?: number | null;
  half?: string | null;
  player?: { id: number } | null;
  assist_player?: { id: number } | null;
}

export const eventOrder = (e: TimedEvent): number => (e.half === 'second' ? 1000 : 0) + (e.minute ?? 0) + (e.added_time ?? 0) / 100;

/** The server records cards as a "foul" with a punishment. */
export function eventKind(e: { type: string; punishment?: string | null }): string {
  if (e.punishment === 'yellow') return 'yellow_card';
  if (e.punishment === 'red') return 'red_card';
  if (e.punishment === 'second_yellow') return 'second_yellow';
  return e.type;
}

/** Who is on the pitch now: the starting players, then every substitution in match order. */
export function splitSquad<P extends { id: number }>(
  players: P[],
  events: TimedEvent[],
  starterIds: number[],
  // shortcut: five-a-side when no lineup was confirmed (same default as the web), read the format when it is stored
  startersCount = 5,
): { pitch: P[]; bench: P[]; subbedOut: Set<number> } {
  const known = starterIds.filter((id) => players.some((p) => p.id === id));
  const onPitch = new Set(known.length ? known : players.slice(0, startersCount).map((p) => p.id));
  const subbedOut = new Set<number>();
  for (const e of events.filter((x) => x.type === 'substitution').sort((a, b) => eventOrder(a) - eventOrder(b))) {
    if (e.player) {
      onPitch.delete(e.player.id);
      subbedOut.add(e.player.id);
    }
    if (e.assist_player) {
      onPitch.add(e.assist_player.id);
      subbedOut.delete(e.assist_player.id);
    }
  }
  return { pitch: players.filter((p) => onPitch.has(p.id)), bench: players.filter((p) => !onPitch.has(p.id)), subbedOut };
}

export function playerStats(events: TimedEvent[], playerId: number): { goals: number; card: 'yellow' | 'red' | null } {
  const own = events.filter((e) => e.player?.id === playerId).map(eventKind);
  return {
    goals: own.filter((k) => k === 'goal' || k === 'penalty_goal').length,
    card: own.some((k) => k === 'red_card' || k === 'second_yellow') ? 'red' : own.includes('yellow_card') ? 'yellow' : null,
  };
}

export interface Counts {
  goals: number;
  yellow: number;
  red: number;
  fouls: number;
  substitutions: number;
}

/** What the recorded events add up to; a second yellow is both a yellow and a red. */
export function countEvents(events: TimedEvent[]): Counts {
  const counts = { goals: 0, yellow: 0, red: 0, fouls: 0, substitutions: 0 };
  for (const e of events) {
    const kind = eventKind(e);
    if (kind === 'goal' || kind === 'penalty_goal') counts.goals += 1;
    if (kind === 'yellow_card' || kind === 'second_yellow') counts.yellow += 1;
    if (kind === 'red_card' || kind === 'second_yellow') counts.red += 1;
    if (e.type === 'foul') counts.fouls += 1;
    if (kind === 'substitution') counts.substitutions += 1;
  }
  return counts;
}

/** The end-match action appears in the last tenth of the final half, counted before the end of its added time. */
export const FINISH_WINDOW = 0.1;

/**
 * May "end match" be offered now? Never during the first half or the break. With no known half
 * length or kick-off time of the second half it stays hidden.
 */
export function canOfferFinish(
  match: {
    status?: string | null;
    half_duration_minutes?: number | null;
    second_half_started_at?: string | null;
    second_half_extra_minutes?: number | null;
    clock_paused_at?: string | null;
  },
  now: number,
): boolean {
  // past regulation time
  if (match.status === 'extra_time' || match.status === 'penalties') return true;
  if (match.status !== 'second_half') return false;
  const length = (match.half_duration_minutes ?? 0) * 60000;
  const since = Date.parse(match.second_half_started_at ?? '');
  const added = (match.second_half_extra_minutes ?? 0) * 60000;
  return length > 0 && Number.isFinite(since) && clockNow(match, now) - since >= length * (1 - FINISH_WINDOW) + added;
}
