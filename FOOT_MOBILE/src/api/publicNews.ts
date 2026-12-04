import { useQueries, useQuery } from '@tanstack/react-query';
import { get } from '@/api/client';
import { usePublicTournaments } from '@/api/publicTournaments';

// Fields from TournamentNewsResource (backend). The payload has no tournament id:
// the feed attaches it from the tournament the item was fetched for.
export interface TournamentNewsItem {
  id: number;
  title: string;
  content?: string | null;
  cover_url?: string | null;
  cover_thumbnail_url?: string | null;
  status?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface NewsFeedItem extends TournamentNewsItem {
  tournamentId: number;
  tournamentName: string;
}

export function getTournamentNews(id: number | string): Promise<{ data: TournamentNewsItem[] }> {
  return get<{ data: TournamentNewsItem[] }>(`/v1/tournaments/${id}/news`, {
    auth: false,
  });
}

export function getTournamentNewsDetail(
  tournamentId: number | string,
  newsId: number | string
): Promise<{ data: TournamentNewsItem }> {
  return get<{ data: TournamentNewsItem }>(`/v1/tournaments/${tournamentId}/news/${newsId}`, {
    auth: false,
  });
}

export function useTournamentNewsDetail(
  tournamentId: number | string | undefined,
  newsId: number | string | undefined
) {
  return useQuery({
    queryKey: ['public', 'tournament-news-detail', String(tournamentId), String(newsId)],
    queryFn: () => getTournamentNewsDetail(tournamentId!, newsId!),
    enabled: Boolean(tournamentId && newsId),
    staleTime: 3 * 60 * 1000,
  });
}

const newsTime = (n: TournamentNewsItem): number => Date.parse(n.published_at ?? n.created_at ?? '') || 0;

// One request per loaded tournament (no global news endpoint exists yet).
// Covers only the tournaments in the first page of the tournaments list.
export function useNewsFeed() {
  const tournamentsQuery = usePublicTournaments();
  const tournaments = Array.isArray(tournamentsQuery.data?.data) ? tournamentsQuery.data.data : [];

  const newsQueries = useQueries({
    queries: tournaments.map((t) => ({
      queryKey: ['public', 'tournament-news', String(t.id)],
      queryFn: () => getTournamentNews(t.id),
      staleTime: 3 * 60 * 1000,
    })),
  });

  const items: NewsFeedItem[] = [];
  newsQueries.forEach((q, i) => {
    const tournament = tournaments[i];
    const list = Array.isArray(q.data?.data) ? q.data.data : [];
    for (const news of list) {
      items.push({ ...news, tournamentId: tournament.id, tournamentName: tournament.name });
    }
  });
  items.sort((a, b) => newsTime(b) - newsTime(a));

  return {
    items,
    isLoading: tournamentsQuery.isLoading || newsQueries.some((q) => q.isLoading),
    isFetching: tournamentsQuery.isFetching || newsQueries.some((q) => q.isFetching),
    isError: tournamentsQuery.isError,
    refetch: () => {
      void tournamentsQuery.refetch();
      newsQueries.forEach((q) => void q.refetch());
    },
  };
}
