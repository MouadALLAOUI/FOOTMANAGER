export const TOURNAMENT_FORMATS = ['groups_knockout', 'groups_only', 'knockout_only', 'league'] as const;

export interface TournamentFormValues {
  name: string;
  tournament_format: string;
  teams_count: string;
  teams_per_group: string;
  qualify_per_group: string;
  knockout_teams: string;
  start_date: string;
  end_date: string;
  location: string;
  description: string;
  registration_fee: string;
  max_players_per_team: string;
  points_for_win: string;
  points_for_draw: string;
  points_for_loss: string;
}

const NUMERIC = [
  'teams_count',
  'teams_per_group',
  'qualify_per_group',
  'knockout_teams',
  'registration_fee',
  'max_players_per_team',
  'points_for_win',
  'points_for_draw',
  'points_for_loss',
];

export const isDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

/** Arabic-Indic digits typed on an Arabic keyboard become the ASCII digits the server validates. */
export const asciiDigits = (value: string): string =>
  value.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16));

export const hasGroups = (format: string): boolean => format.startsWith('groups_');

/**
 * Request body for create (initial = undefined) or edit. Edit sends only what changed, because the server
 * rebuilds the group structure whenever a structural key is present. Same derivation as the web form.
 */
export function tournamentBody(values: TournamentFormValues, initial?: TournamentFormValues): Record<string, string | number | null> {
  const format = values.tournament_format;
  const grouped = hasGroups(format);
  const qualifies = format === 'groups_knockout' || format === 'groups_double_round_robin_knockout';
  const used: Partial<TournamentFormValues> = { ...values };
  if (!grouped) delete used.teams_per_group;
  if (!qualifies) delete used.qualify_per_group;
  if (format !== 'knockout_only') delete used.knockout_teams;

  const body: Record<string, string | number | null> = {};
  for (const [key, raw] of Object.entries(used)) {
    if (initial && initial[key as keyof TournamentFormValues] === raw) continue;
    const text = raw.trim();
    // Left empty: null clears an optional value on edit and falls back to the server default on create.
    if (text === '') {
      if (initial) body[key] = key === 'registration_fee' ? 0 : null;
      continue;
    }
    body[key] = NUMERIC.includes(key) ? Number(asciiDigits(text)) : key.endsWith('_date') ? asciiDigits(text) : text;
  }

  const structural = ['tournament_format', 'teams_count', 'teams_per_group', 'qualify_per_group'];
  if (qualifies && (!initial || structural.some((key) => key in body))) {
    const teams = Number(asciiDigits(values.teams_count));
    const perGroup = Math.max(2, Number(asciiDigits(values.teams_per_group)));
    const groups = Math.min(Math.max(Math.ceil(teams / perGroup), 2), 16);
    body.knockout_teams = groups * Number(asciiDigits(values.qualify_per_group));
  }
  return body;
}
