import { useQuery } from '@tanstack/react-query';
import { get } from '@/api/client';

// Public live feed: GET /v1/live (LiveMatchController) and GET /v1/live/{match}.
// Field names follow Match\Resources\MatchResource, EventResource and StatisticsResource.
export interface LiveTeam {
  id: number | null;
  name: string | null;
  logo_url?: string | null;
}

export interface LiveEvent {
  id: number;
  team_id: number | null;
  type: string;
  minute: number | null;
  added_time?: number | null;
  description?: string | null;
  player?: { id: number; name: string | null; number?: number | null } | null;
  assist_player?: { id: number; name: string | null; number?: number | null } | null;
  team_name?: string | null;
}

export interface LiveStatistics {
  team_id: number;
  team_name?: string | null;
  possession?: number | null;
  shots?: number | null;
  shots_on_target?: number | null;
  corners?: number | null;
  fouls?: number | null;
  yellow_cards?: number | null;
  red_cards?: number | null;
}

export interface LiveMatch {
  id: number;
  status: string;
  is_live: boolean;
  is_finished: boolean;
  period?: string | null;
  minute?: number | null;
  added_time?: number | null;
  home_team: LiveTeam;
  away_team: LiveTeam;
  score: { home: number | null; away: number | null };
  stadium?: { id: number; name: string; city?: string | null } | null;
  competition_name?: string | null;
  events?: LiveEvent[];
  statistics?: LiveStatistics[];
}

interface LiveMatchesResponse {
  data: LiveMatch[];
}

interface LiveMatchResponse {
  data: LiveMatch;
}

export function getLiveMatches(): Promise<LiveMatchesResponse> {
  return get<LiveMatchesResponse>('/v1/live', { auth: false });
}

export function getLiveMatch(id: number | string): Promise<LiveMatchResponse> {
  return get<LiveMatchResponse>(`/v1/live/${id}`, { auth: false });
}

// Polled while the screen is mounted: a live score changes every few seconds.
const LIVE_POLL_MS = 20_000;

export function useLiveMatches() {
  return useQuery({
    queryKey: ['public', 'live-matches-feed'],
    queryFn: getLiveMatches,
    refetchInterval: LIVE_POLL_MS,
    staleTime: 0,
  });
}

export function useLiveMatch(id: number | string | undefined) {
  return useQuery({
    queryKey: ['public', 'live-match', String(id)],
    queryFn: () => getLiveMatch(id!),
    enabled: id !== undefined && id !== null && id !== '',
    refetchInterval: LIVE_POLL_MS,
    staleTime: 0,
  });
}
