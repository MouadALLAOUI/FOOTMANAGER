import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { committeeApi, type CommitteeTournamentDetail, useCommitteeTournament } from '@/api/committeeTournaments';
import { buzz } from '@/components/match/Alive';
import { ChoiceChips } from '@/components/tournament/ChoiceChips';
import { NumberStepper } from '@/components/tournament/NumberStepper';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { asciiDigits, hasGroups, isDate, TOURNAMENT_FORMATS, tournamentBody, type TournamentFormValues } from '@/utils/tournamentForm';

const STEPS = ['basics', 'when'] as const;
// what must be right before leaving each step
const STEP_FIELDS: (keyof TournamentFormValues)[][] = [['name', 'teams_count'], ['start_date', 'end_date']];

const text = (value: unknown): string => (value == null ? '' : String(value));

function toValues(tournament?: CommitteeTournamentDetail): TournamentFormValues {
  return {
    name: text(tournament?.name),
    tournament_format: tournament?.tournament_format ?? 'groups_knockout',
    teams_count: text(tournament?.teams_count ?? 8),
    teams_per_group: text(tournament?.teams_per_group ?? 4),
    qualify_per_group: text(tournament?.qualify_per_group ?? 2),
    knockout_teams: text(tournament?.knockout_teams ?? 4),
    start_date: text(tournament?.start_date).slice(0, 10),
    end_date: text(tournament?.end_date).slice(0, 10),
    location: text(tournament?.location),
    description: text(tournament?.description),
    registration_fee: Number(tournament?.registration_fee) ? String(Number(tournament?.registration_fee)) : '',
    max_players_per_team: text(tournament?.max_players_per_team),
    points_for_win: text(tournament?.points_for_win ?? 3),
    points_for_draw: text(tournament?.points_for_draw ?? 1),
    points_for_loss: text(tournament?.points_for_loss ?? 0),
  };
}

const daysFromNow = (days: number): string => {
  const date = new Date(Date.now() + days * 86_400_000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** Create a tournament, or edit one when `?id=` is present. */
export default function TournamentFormScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const query = useCommitteeTournament(id);

  if (id && query.isLoading) return <Loading />;
  if (id && !query.data) {
    return (
      <Screen>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }
  return <Form key={id ?? 'new'} tournament={id ? query.data?.data : undefined} />;
}

function Form({ tournament }: { tournament?: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const { run, busy } = useRun();
  const [initial] = useState(() => toValues(tournament));
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(0);
  const [more, setMore] = useState(false);

  const set = (key: keyof TournamentFormValues) => (value: string) => setValues((v) => ({ ...v, [key]: value }));
  const format = values.tournament_format;
  const teams = Number(asciiDigits(values.teams_count));

  const errors: Partial<Record<keyof TournamentFormValues, string>> = {};
  if (!values.name.trim()) errors.name = t('committee.form.required');
  if (!Number.isInteger(teams) || teams < 2 || teams > 64) errors.teams_count = t('committee.form.teamsRange');
  if (!isDate(asciiDigits(values.start_date))) errors.start_date = t('committee.form.dateFormat');
  const end = asciiDigits(values.end_date.trim());
  if (end && (!isDate(end) || end < asciiDigits(values.start_date))) errors.end_date = t('committee.form.endDate');
  const error = (key: keyof TournamentFormValues) => (submitted ? errors[key] : undefined);

  const stepError = STEP_FIELDS[step].map((key) => errors[key]).find(Boolean);
  const last = step === STEPS.length - 1;
  const goTo = (next: number) => {
    setSubmitted(false);
    setStep(next);
  };

  const submit = () => {
    setSubmitted(true);
    if (stepError) return;
    if (!last) return goTo(step + 1);
    const body = tournamentBody(values, tournament ? initial : undefined);
    if (tournament) {
      run(() => committeeApi.update(tournament.id, body), () => router.back());
    } else {
      run(
        () => committeeApi.create(body),
        (data) => {
          const created = (data as { data: CommitteeTournamentDetail }).data;
          router.replace({ pathname: '/(committee)/tournaments/[id]', params: { id: String(created.id) } });
        },
      );
    }
  };

  const field = (key: keyof TournamentFormValues, label: string, extra?: React.ComponentProps<typeof Input>) => (
    <Input label={label} value={values[key]} onChangeText={set(key)} error={error(key)} {...extra} />
  );
  const numeric = { keyboardType: 'numeric' } as const;
  const counter = (key: keyof TournamentFormValues, label: string, min: number, max: number) => (
    <NumberStepper label={label} value={Number(asciiDigits(values[key])) || min} min={min} max={max} onChange={(next) => set(key)(String(next))} />
  );

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.row} accessibilityRole="progressbar">
          {STEPS.map((key, index) => (
            <View key={key} style={styles.cell}>
              <View style={[styles.bar, { backgroundColor: index <= step ? colors.primary : colors.border }]} />
              <AppText variant="captionBold" align="center" muted={index !== step}>
                {t(`committee.form.step.${key}`)}
              </AppText>
            </View>
          ))}
        </View>

        {step === 0 ? (
          <>
            {field('name', t('committee.form.name'), { maxLength: 255 })}

            <View style={styles.group}>
              <AppText variant="bodyBold">{t('committee.form.format')}</AppText>
              {TOURNAMENT_FORMATS.map((value) => {
                const active = value === format;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      buzz();
                      set('tournament_format')(value);
                    }}
                    style={[styles.format, { backgroundColor: active ? colors.primaryMuted : colors.surface, borderColor: active ? colors.primary : colors.border }]}
                  >
                    <AppText variant="bodyBold">{t(`committee.format.${value}`)}</AppText>
                    <AppText variant="caption" muted>
                      {t(`committee.formatHint.${value}`)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            {counter('teams_count', t('committee.form.teamsCount'), 2, 64)}
            {hasGroups(format) ? counter('teams_per_group', t('committee.form.perGroup'), 2, 16) : null}
            {format === 'groups_knockout' || format === 'groups_double_round_robin_knockout'
              ? counter('qualify_per_group', t('committee.form.qualify'), 1, 8)
              : null}
            {format === 'knockout_only' ? counter('knockout_teams', t('committee.form.knockoutTeams'), 2, 64) : null}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <View style={styles.group}>
              {/* shortcut: typed dates (no date-picker dependency); swap in a native picker when one is added. */}
              {field('start_date', t('committee.form.startDate'), { placeholder: '2027-01-31', keyboardType: 'numbers-and-punctuation' })}
              <ChoiceChips
                value={values.start_date}
                onChange={set('start_date')}
                options={([['week', 7], ['twoWeeks', 14], ['month', 30]] as const).map(([key, days]) => ({
                  value: daysFromNow(days),
                  label: t(`committee.form.in.${key}`),
                }))}
              />
            </View>
            {field('end_date', t('committee.form.endDateLabel'), { placeholder: '2027-02-28', keyboardType: 'numbers-and-punctuation' })}
            {field('location', t('committee.form.location'), { maxLength: 255 })}

            <Button title={t('committee.form.more')} variant="outline" onPress={() => setMore((open) => !open)} fullWidth />
            {more ? (
              <>
                {field('description', t('committee.form.description'), { maxLength: 2000 })}
                {field('registration_fee', t('committee.form.fee'), numeric)}
                {field('max_players_per_team', t('committee.form.maxPlayers'), numeric)}
                <View style={styles.row}>
                  {(['points_for_win', 'points_for_draw', 'points_for_loss'] as const).map((key) => (
                    <View key={key} style={styles.cell}>
                      {field(key, t(`committee.form.${key}`), numeric)}
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </>
        ) : null}

        {submitted && stepError ? (
          <AppText variant="caption" color={colors.danger}>
            {stepError}
          </AppText>
        ) : null}

        <Button
          title={!last ? t('committee.form.continue') : tournament ? t('committee.form.save') : t('committee.form.create')}
          onPress={submit}
          loading={busy}
          fullWidth
        />
        {step > 0 ? <Button title={t('committee.live.back')} variant="ghost" onPress={() => goTo(step - 1)} fullWidth /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing['3xl'], gap: spacing.md },
  group: { gap: spacing.sm },
  format: { borderWidth: 2, borderRadius: radius.md, padding: spacing.sm, minHeight: 56, justifyContent: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1, gap: spacing.xs },
  bar: { height: 6, borderRadius: radius.full },
});
