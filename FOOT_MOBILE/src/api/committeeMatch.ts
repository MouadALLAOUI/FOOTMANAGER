import { useQuery } from '@tanstack/react-query';

import { del, get, post, put } from '@/api/client';
import type { CommitteeFixtureMatch, CommitteeTeamBrief } from '@/api/committeeTournaments';
import type { Half } from '@/utils/matchDay';

// Every key starts with ['committee','tournaments'] so useRun() refreshes it after a write.

interface PlayerRef {
  id: number;
  name: string;
  number?: number | null;
}

export interface MatchDetailEvent {
  id: number;
  type: string;
  punishment?: string | null;
  minute?: number | null;
  added_time?: number | null;
  half?: Half | null;
  team?: { id: number; name: string } | null;
  player?: PlayerRef | null;
  assist_player?: PlayerRef | null;
}

export const REFEREE_ROLES = ['main', 'assistant1', 'assistant2', 'fourth'] as const;
export type RefereeRole = (typeof REFEREE_ROLES)[number];

export interface MatchDetail {
  id: number;
  scheduled_at?: string | null;
  round?: { id: number; name: string; stage?: string | null } | null;
  group?: { id: number; name: string } | null;
  home_team?: CommitteeTeamBrief | null;
  away_team?: CommitteeTeamBrief | null;
  match?:
    | (CommitteeFixtureMatch & {
        half_duration_minutes?: number | null;
        kicked_off_at?: string | null;
        started_at?: string | null;
        second_half_started_at?: string | null;
        clock_paused_at?: string | null;
        first_half_extra_minutes?: number | null;
        second_half_extra_minutes?: number | null;
        events?: MatchDetailEvent[];
        referees?: { role: RefereeRole; referee_id: number; name?: string | null }[];
        player_of_the_match?: { player_id: number } | null;
      })
    | null;
  suspended_players?: { player_id: number }[];
}

export interface SquadPlayer extends PlayerRef {
  position?: string | null;
  photo_url?: string | null;
  photo_thumbnail_url?: string | null;
  in_squad: boolean;
}

export interface Squad {
  players: SquadPlayer[];
  squad_count: number;
  max?: number | null;
  warning?: string | null;
}

export interface Terrain {
  id: number;
  name: string;
  city?: string | null;
  type?: string | null;
  slot_available?: boolean | null;
}

export interface BracketFixture {
  id: number;
  home_team?: CommitteeTeamBrief | null;
  away_team?: CommitteeTeamBrief | null;
  bye_team?: CommitteeTeamBrief | null;
  home_score?: number | null;
  away_score?: number | null;
  winner_team_id?: number | null;
  status?: string | null;
  scheduled_at?: string | null;
}

export interface BracketRound {
  round_id: number;
  name: string;
  stage: string;
  fixtures: BracketFixture[];
}

export interface DrawProposal {
  assignments: {
    fixture_id: number;
    home_team_id: number | null;
    away_team_id: number | null;
    home_team?: { name: string } | null;
    away_team?: { name: string } | null;
    match_label?: string | null;
  }[];
}

export interface StatRow {
  player_id: number;
  name: string;
  team_name?: string | null;
  count: number;
}

export interface TournamentStatistics {
  summary: { matches_played: number; total_goals: number; average_goals_per_match: number };
  top_scorers: StatRow[];
  top_assists: StatRow[];
  yellow_cards: StatRow[];
  red_cards: StatRow[];
}

const base = (id: number | string) => `/committee/tournaments/${id}`;
const fixture = (id: string, fixtureId: string) => `${base(id)}/fixtures/${fixtureId}`;
const squad = (id: number | string, teamId: number | string) => `${base(id)}/teams/${teamId}/squad`;
const key = (id: number | string, ...rest: unknown[]) => ['committee', 'tournaments', String(id), ...rest];

export function useMatchDetail(id: string, fixtureId: string) {
  return useQuery({
    queryKey: key(id, 'fixture', fixtureId),
    queryFn: () => get<{ data: MatchDetail }>(`${fixture(id, fixtureId)}/result`),
  });
}

export function useSquad(id: number | string, teamId: number | string | undefined) {
  return useQuery({
    queryKey: key(id, 'squad', String(teamId)),
    queryFn: () => get<Squad>(squad(id, teamId!)),
    enabled: teamId != null,
  });
}

export function useTerrains(id: string, date: string, time: string, enabled: boolean) {
  return useQuery({
    queryKey: key(id, 'terrains', date, time),
    queryFn: () => get<{ data: { terrains: Terrain[] } }>(`${base(id)}/fixtures/terrains`, { params: { date, time } }),
    enabled,
  });
}

type Lineup = { player_id: number; is_starter: boolean }[];

export function useLineups(id: string, fixtureId: string) {
  return useQuery({
    queryKey: key(id, 'lineups', fixtureId),
    queryFn: () => get<{ data: { home: Lineup; away: Lineup } }>(`${fixture(id, fixtureId)}/lineups`),
  });
}

export function useReferees() {
  // under the shared prefix so adding a referee refreshes the list
  return useQuery({
    queryKey: ['committee', 'tournaments', 'referees'],
    queryFn: () => get<{ data: { id: number; name: string }[] }>('/committee/referees'),
  });
}

export function useBracket(id: number | string) {
  return useQuery({
    queryKey: key(id, 'bracket'),
    queryFn: () => get<{ data: BracketRound[] }>(`${base(id)}/bracket`),
  });
}

export function useStatistics(id: number | string) {
  return useQuery({
    queryKey: key(id, 'statistics'),
    queryFn: () => get<{ data: TournamentStatistics }>(`${base(id)}/statistics`),
  });
}

export const matchApi = {
  start: (id: string, f: string) => post(`${fixture(id, f)}/start`),
  secondHalf: (id: string, f: string) => post(`${fixture(id, f)}/start-second-half`),
  /** Pauses or resumes the running half, or sets its added minutes. */
  clock: (id: string, f: string, body: { paused?: boolean; added_minutes?: number }) => post(`${fixture(id, f)}/clock`, body),
  // never send `events` here: the server would replace every recorded event with it
  update: (id: string, f: string, body: object) => put(`${fixture(id, f)}/result`, body),
  storeScore: (id: string, f: string, body: object) => post(`${fixture(id, f)}/result`, body),
  addReferee: (body: { name: string; phone: string | null }) => post('/committee/referees', body),
  addEvent: (id: string, f: string, body: object) => post(`${fixture(id, f)}/events`, body),
  removeEvent: (id: string, f: string, eventId: number) => del(`${fixture(id, f)}/events/${eventId}`),
  schedule: (id: string, f: string, body: object) => put(fixture(id, f), body),
  postpone: (id: string, f: string) => post(`${fixture(id, f)}/postpone`),
  cancel: (id: string, f: string) => post(`${fixture(id, f)}/cancel`),
  restore: (id: string, f: string) => post(`${fixture(id, f)}/restore`),
  addPlayers: (id: string, teamId: string, players: { name: string; number?: number }[]) =>
    post(`${squad(id, teamId)}/bulk`, { players }),
  /** Adds to or removes from this tournament's list; the player record stays. */
  togglePlayer: (id: string, teamId: string, playerId: number) => put(`${squad(id, teamId)}/${playerId}`),
  assignSlots: (id: number, slots: { id: number; side: 'home' | 'away'; team_id: number | null }[]) =>
    put(`${base(id)}/fixtures/slots`, { slots }),
  /** Dated matches with empty team places, for the committee to fill. */
  layout: (id: number) => post(`${base(id)}/fixtures/layout`, { stage: 'group' }),
  createBracket: (id: number) => post(`${base(id)}/bracket`),
  populateBracket: (id: number) => post(`${base(id)}/bracket/populate`),
  proposeDraw: (id: number) => post<{ data: DrawProposal }>(`${base(id)}/bracket/auto-draw-proposal`),
  confirmBracketDraw: (id: number, assignments: DrawProposal['assignments']) =>
    post(`${base(id)}/bracket/confirm-draw`, {
      assignments: assignments.map(({ fixture_id, home_team_id, away_team_id }) => ({ fixture_id, home_team_id, away_team_id })),
    }),
};
