/** The cover a tournament without its own picture gets: stable per tournament, varied across them. */
export const COVER_SCENES = ['trophy', 'pitch', 'stadium', 'kick', 'goal', 'ball'] as const;
export const COVER_TONES = ['night', 'lime', 'paper'] as const;

export function coverFor(id: number): { scene: (typeof COVER_SCENES)[number]; tone: (typeof COVER_TONES)[number] } {
  const n = Math.abs(Math.trunc(id)) || 0;
  // eighteen combinations before one repeats; neighbours differ in both shape and colour
  return { scene: COVER_SCENES[n % 6], tone: COVER_TONES[(n + Math.floor(n / 6)) % 3] };
}
