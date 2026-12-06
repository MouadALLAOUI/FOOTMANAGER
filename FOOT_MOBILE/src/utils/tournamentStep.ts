/** Where a tournament stands and the one thing the committee should do next. */
export const STAGES = ['setup', 'teams', 'draw', 'matches', 'champion'] as const;

export interface NextStep {
  /** index into STAGES */
  stage: number;
  /** translation key suffix under committee.next, or null when there is nothing left to do */
  key: 'openRegistration' | 'addTeams' | 'draw' | 'generate' | 'start' | 'play' | 'knockout' | null;
  tab: 'overview' | 'teams' | 'draw' | 'fixtures';
}

interface TournamentLike {
  status: string;
  tournament_format?: string | null;
  teams_count?: number;
  draw_confirmed_at?: string | null;
  stats?: { registered_teams?: number; fixtures?: number; finished_matches?: number };
}

export function nextStep(tournament: TournamentLike): NextStep | null {
  const { status, stats } = tournament;
  const format = tournament.tournament_format ?? '';
  const fixtures = stats?.fixtures ?? 0;

  if (status === 'draft') return { stage: 0, key: 'openRegistration', tab: 'overview' };
  if (status === 'open_for_registration') return { stage: 1, key: 'addTeams', tab: 'teams' };
  if (status === 'registration_closed') {
    if ((stats?.registered_teams ?? 0) < (tournament.teams_count ?? 0)) return { stage: 1, key: 'addTeams', tab: 'teams' };
    if (format.startsWith('groups_') && !tournament.draw_confirmed_at) return { stage: 2, key: 'draw', tab: 'draw' };
    if (format !== 'knockout_only' && fixtures === 0) return { stage: 2, key: 'generate', tab: 'draw' };
    return { stage: 3, key: 'start', tab: 'overview' };
  }
  if (status === 'in_progress') {
    // every match played (or none yet, as in a straight knockout) leads to the bracket
    const left = fixtures > (stats?.finished_matches ?? 0);
    return { stage: 3, key: left ? 'play' : 'knockout', tab: 'fixtures' };
  }
  if (status === 'completed') return { stage: 4, key: null, tab: 'fixtures' };
  return null; // cancelled
}

export type BarAction = 'openRegistration' | 'closeRegistration' | 'start' | 'continue';

/** The one button pinned under the tournament page, given the stage being looked at. */
export function barAction(tournament: TournamentLike, viewing: number): BarAction | null {
  const step = nextStep(tournament);
  if (!step) return null;
  if (step.key === 'openRegistration' || step.key === 'start') return step.key;
  const full = (tournament.stats?.registered_teams ?? 0) >= (tournament.teams_count ?? Infinity);
  if (tournament.status === 'open_for_registration' && full) return 'closeRegistration';
  return viewing === step.stage ? null : 'continue';
}
