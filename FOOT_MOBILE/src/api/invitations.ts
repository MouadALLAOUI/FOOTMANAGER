import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { get, post, put, del } from '@/api/client';

// Smart Invitation Center. Player call-ups reuse player_match_requests on the backend;
// tournament invitations are interest only and never register a team by themselves.

export type InvitationState = 'sent' | 'viewed' | 'accepted' | 'declined' | 'expired' | 'cancelled';
export type InvitationFilter = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';

export interface Paged<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; city?: string | null };
}

export interface InvitationMatch {
  id: number;
  type: string;
  status: string;
  match_datetime: string | null;
  player_format: string | null;
  players_needed: number | null;
  players_remaining: number | null;
  team: { id: number; name: string; logo_url: string | null; city: string | null } | null;
  stadium: { id: number | null; name: string; city: string | null } | null;
}

export interface DiscoveredPlayer {
  id: number;
  name: string | null;
  photo_url: string | null;
  city: string | null;
  position: string | null;
  skill_level: string | null;
  availability_status: string | null;
  is_favorite: boolean;
  can_invite: boolean;
  reason: string | null;
}

interface InvitationBase {
  id: number;
  state: InvitationState;
  message: string | null;
  created_at: string | null;
  expires_at: string | null;
  viewed_at: string | null;
  responded_at: string | null;
  reminder_count: number;
  can_remind?: boolean;
  dispatch_status?: string | null;
  sender_name?: string | null;
}

export interface PlayerInvitation extends InvitationBase {
  kind: 'player_match';
  player?: { id: number; name: string | null; photo_url: string | null; position: string | null; city: string | null };
  match?: InvitationMatch | null;
}

export interface TournamentInvitationItem extends InvitationBase {
  kind: 'tournament_team';
  manager_name?: string | null;
  tournament: {
    id: number;
    name: string;
    logo_url: string | null;
    cover_url: string | null;
    location: string | null;
    start_date: string | null;
    tournament_format: string | null;
    status: string;
    registration_end_at: string | null;
    registration_fee: number | string | null;
  } | null;
  team: { id: number; name: string; logo_url: string | null; city: string | null } | null;
  registration: { status: string; can_register: boolean; next_action: 'register' | 'registration_closed' | null };
}

export interface DiscoveredTeam {
  id: number;
  name: string;
  logo_url: string | null;
  city: string | null;
  category: string | null;
  manager_name: string | null;
  is_favorite: boolean;
  previous_state: InvitationState | null;
  can_invite: boolean;
  reason: string | null;
}

export type StateCounts = Record<InvitationState, number> & { total: number };

export interface SendResult {
  sent: number[];
  skipped: Record<string, string>;
}

const keys = {
  all: ['invitations'] as const,
  matches: ['invitations', 'manager', 'matches'] as const,
  discoverPlayers: (p: object) => ['invitations', 'manager', 'discover', p] as const,
  matchTrack: (id: number | string) => ['invitations', 'manager', 'match', String(id)] as const,
  outgoingPlayers: ['invitations', 'manager', 'outgoing'] as const,
  playerOne: (id: number | string) => ['invitations', 'player', String(id)] as const,
  incomingTournament: (s?: string) => ['invitations', 'manager', 'tournament', 'list', s ?? 'all'] as const,
  tournamentOne: (id: number | string) => ['invitations', 'manager', 'tournament', String(id)] as const,
  preferences: ['invitations', 'preferences'] as const,
  discoverTeams: (t: number | string, p: object) => ['invitations', 'committee', 'discover', String(t), p] as const,
  committeeTrack: (t: number | string) => ['invitations', 'committee', 'track', String(t)] as const,
};

// Responses change while the sender watches: refresh on a short interval and show "updated at".
const LIVE_MS = 30 * 1000;

/* ---------------- Manager: player call-ups ---------------- */

export function useInvitableMatches() {
  return useQuery({
    queryKey: keys.matches,
    queryFn: () => get<{ data: InvitationMatch[] }>('/manager/invitations/matches'),
  });
}

export interface PlayerDiscoveryParams {
  match_request_id: number;
  city?: string;
  position?: string;
  search?: string;
  favorites?: boolean;
}

export function useDiscoverPlayers(params: PlayerDiscoveryParams | null) {
  return useInfiniteQuery({
    queryKey: keys.discoverPlayers(params ?? {}),
    enabled: Boolean(params?.match_request_id),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      get<Paged<DiscoveredPlayer>>('/manager/invitations/players/discover', {
        params: { ...params, favorites: params?.favorites ? 1 : undefined, page: pageParam },
      }),
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
}

export function useSendPlayerInvitations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { match_request_id: number; player_ids: number[]; message?: string | null }) =>
      post<{ data: SendResult }>('/manager/invitations/players', body),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useMatchInvitations(matchId: number | string | undefined) {
  return useQuery({
    queryKey: keys.matchTrack(matchId ?? ''),
    enabled: Boolean(matchId),
    refetchInterval: LIVE_MS,
    queryFn: () =>
      get<{ data: { match: InvitationMatch; counts: StateCounts; invitations: PlayerInvitation[] } }>(
        `/manager/invitations/matches/${matchId}`,
      ),
  });
}

export function useOutgoingPlayerInvitations() {
  return useInfiniteQuery({
    queryKey: keys.outgoingPlayers,
    initialPageParam: 1,
    refetchInterval: LIVE_MS,
    queryFn: ({ pageParam }) => get<Paged<PlayerInvitation>>('/manager/invitations/players', { params: { page: pageParam } }),
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
}

export function usePlayerInvitationAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'cancel' | 'remind' }) =>
      post<{ data: PlayerInvitation }>(`/manager/invitations/players/${id}/${action}`),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useTogglePlayerFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) =>
      on
        ? post<{ data: { is_favorite: boolean } }>(`/manager/invitations/favorites/players/${id}`)
        : del<{ data: { is_favorite: boolean } }>(`/manager/invitations/favorites/players/${id}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['invitations', 'manager', 'discover'] }),
  });
}

/* ---------------- Player: incoming call-up ---------------- */

export function usePlayerInvitation(id: number | string | undefined) {
  return useQuery({
    queryKey: keys.playerOne(id ?? ''),
    enabled: Boolean(id),
    queryFn: () => get<{ data: PlayerInvitation }>(`/player/invitations/${id}`),
  });
}

/* ---------------- Manager: incoming tournament invitations ---------------- */

export function useIncomingTournamentInvitations(state?: InvitationFilter) {
  return useInfiniteQuery({
    queryKey: keys.incomingTournament(state),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      get<Paged<TournamentInvitationItem>>('/manager/tournament-invitations', { params: { state, page: pageParam } }),
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
}

export function useTournamentInvitation(id: number | string | undefined) {
  return useQuery({
    queryKey: keys.tournamentOne(id ?? ''),
    enabled: Boolean(id),
    queryFn: () => get<{ data: TournamentInvitationItem }>(`/manager/tournament-invitations/${id}`),
  });
}

export function useRespondTournamentInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) =>
      post<{ data: TournamentInvitationItem }>(`/manager/tournament-invitations/${id}/${accept ? 'accept' : 'decline'}`),
    onSuccess: (res) => qc.setQueryData(keys.tournamentOne(res.data.id), res),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export interface ManagerTournamentStatus {
  id: number;
  status: string;
  teams_count: number;
  registered_teams: number;
  remaining_teams: number;
  can_register: boolean;
  my_registration: string | null;
  registration_end_at: string | null;
  requires_registration_fee: boolean;
}

/** The manager's view of one tournament: may my team ask to join, and how many places are left. */
export function useManagerTournament(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['invitations', 'manager', 'tournament-status', String(id)] as const,
    enabled: enabled && Boolean(id),
    queryFn: () => get<{ data: ManagerTournamentStatus }>(`/manager/tournaments/${id}`),
  });
}

/** Official registration: the existing manager endpoint, with its own rules and approval. */
export function useRegisterForTournament() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tournamentId: number) => post(`/manager/tournaments/${tournamentId}/register`),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useInvitationPreferences(enabled = true) {
  return useQuery({
    queryKey: keys.preferences,
    enabled,
    queryFn: () => get<{ data: { accepts_tournament_invitations: boolean } }>('/manager/invitation-preferences'),
  });
}

export function useUpdateInvitationPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (accepts: boolean) =>
      put<{ data: { accepts_tournament_invitations: boolean } }>('/manager/invitation-preferences', {
        accepts_tournament_invitations: accepts,
      }),
    onSuccess: (res) => qc.setQueryData(keys.preferences, res),
  });
}

/* ---------------- Committee: tournament invitations ---------------- */

export interface TeamDiscoveryParams {
  city: string;
  search?: string;
  favorites?: boolean;
  not_invited?: boolean;
}

export function useDiscoverTeams(tournamentId: number | string | undefined, params: TeamDiscoveryParams) {
  return useInfiniteQuery({
    queryKey: keys.discoverTeams(tournamentId ?? '', params),
    enabled: Boolean(tournamentId) && params.city.trim().length > 0,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      get<Paged<DiscoveredTeam>>(`/committee/tournaments/${tournamentId}/invitations/discover`, {
        params: {
          ...params,
          favorites: params.favorites ? 1 : undefined,
          not_invited: params.not_invited ? 1 : undefined,
          page: pageParam,
        },
      }),
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
}

export function useSendTournamentInvitations(tournamentId: number | string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { team_ids: number[]; message?: string | null }) =>
      post<{ data: SendResult }>(`/committee/tournaments/${tournamentId}/invitations`, body),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useCommitteeInvitations(tournamentId: number | string | undefined) {
  return useQuery({
    queryKey: keys.committeeTrack(tournamentId ?? ''),
    enabled: Boolean(tournamentId),
    refetchInterval: LIVE_MS,
    queryFn: () =>
      get<{ data: { counts: StateCounts; invitations: TournamentInvitationItem[] } }>(
        `/committee/tournaments/${tournamentId}/invitations`,
      ),
  });
}

export function useCommitteeInvitationAction(tournamentId: number | string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'cancel' | 'remind' }) =>
      post(`/committee/tournaments/${tournamentId}/invitations/${id}/${action}`),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useToggleTeamFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) =>
      on ? post(`/committee/invitations/favorites/teams/${id}`) : del(`/committee/invitations/favorites/teams/${id}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['invitations', 'committee', 'discover'] }),
  });
}
