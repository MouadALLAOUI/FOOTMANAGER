/**
 * One colour per group, all dark enough for white text. The name is always shown with it.
 * shortcut: twelve colours, so a thirteenth group repeats the first; add colours if tournaments grow.
 */
export const GROUP_COLORS = [
  '#0F766E', '#6D28D9', '#B45309', '#0E7490', '#9F1239', '#3F6212',
  '#334155', '#86198F', '#1E40AF', '#7C2D12', '#115E59', '#4C1D95',
] as const;

/** By creation order, so a renamed group keeps its colour (the server lists groups by name). */
export function groupColor(groupId: number, allIds: number[]): string | undefined {
  const index = [...allIds].sort((a, b) => a - b).indexOf(groupId);
  return index < 0 ? undefined : GROUP_COLORS[index % GROUP_COLORS.length];
}

/**
 * Seeded draw: pot by pot, each team goes to a random group that has the fewest teams from
 * that pot, then the fewest teams overall, and still has room.
 */
export function potDraw(
  pots: number[][],
  groupIds: number[],
  capacity: number,
  random: () => number = Math.random,
): { team_id: number; group_id: number }[] {
  const shuffle = <T>(items: T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const size = new Map(groupIds.map((id) => [id, 0]));
  const result: { team_id: number; group_id: number }[] = [];

  for (const pot of pots) {
    const fromPot = new Map(groupIds.map((id) => [id, 0]));
    for (const team_id of shuffle(pot)) {
      // the sort is stable, so ties keep the shuffled order
      const [group_id] = shuffle(groupIds)
        .filter((id) => size.get(id)! < capacity)
        .sort((a, b) => fromPot.get(a)! - fromPot.get(b)! || size.get(a)! - size.get(b)!);
      if (group_id === undefined) return result;
      size.set(group_id, size.get(group_id)! + 1);
      fromPot.set(group_id, fromPot.get(group_id)! + 1);
      result.push({ team_id, group_id });
    }
  }
  return result;
}
