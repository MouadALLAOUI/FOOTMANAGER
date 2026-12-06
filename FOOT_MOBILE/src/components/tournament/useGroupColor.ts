import { type CommitteeTournamentDetail, useTournamentDraw } from '@/api/committeeTournaments';
import { groupColor } from '@/utils/groups';
import { hasGroups } from '@/utils/tournamentForm';

/** A group's colour once it is complete (or the draw is confirmed); undefined before that. */
export function useGroupColor(tournament: CommitteeTournamentDetail): (groupId?: number | null) => string | undefined {
  const groups = useTournamentDraw(tournament.id, hasGroups(tournament.tournament_format ?? '')).data?.data ?? [];
  const ids = groups.map((g) => g.group_id);
  return (groupId) => {
    const group = groups.find((g) => g.group_id === groupId);
    if (!group) return undefined;
    const full = group.team_count >= (tournament.teams_per_group || Infinity);
    return full || tournament.draw_confirmed_at ? groupColor(group.group_id, ids) : undefined;
  };
}
