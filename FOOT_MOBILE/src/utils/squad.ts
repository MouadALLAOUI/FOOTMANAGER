export const POSITIONS = ['goalkeeper', 'defender', 'midfielder', 'forward'] as const;
export type Position = (typeof POSITIONS)[number];

export interface Slot {
  key: string;
  position: Position;
  /** ASCII digits as typed; empty means no number yet */
  number: string;
  name: string;
}

export type SlotProblem = 'name' | 'number' | 'sameName' | 'sameNumber';

/** An empty field is a valid "no number". */
export const isNumber = (text: string): boolean => text === '' || /^\d{1,2}$/.test(text);

/**
 * What is wrong with each typed slot, before anything is sent. The server's one-by-one add
 * does not check shirt numbers, so this is the guard against two players sharing one.
 */
export function slotProblems(slots: Slot[], roster: { name: string; number?: number | null }[]): Map<string, SlotProblem> {
  const names = new Set(roster.map((p) => p.name.trim().toLowerCase()));
  const numbers = new Set(roster.flatMap((p) => (p.number ? [p.number] : [])));
  const problems = new Map<string, SlotProblem>();

  for (const slot of slots) {
    const name = slot.name.trim().toLowerCase();
    if (!name && !slot.number) continue;
    const number = Number(slot.number);
    if (!name) problems.set(slot.key, 'name');
    else if (!isNumber(slot.number)) problems.set(slot.key, 'number');
    else if (names.has(name)) problems.set(slot.key, 'sameName');
    else if (number && numbers.has(number)) problems.set(slot.key, 'sameNumber');
    if (name) names.add(name);
    if (number) numbers.add(number);
  }
  return problems;
}
