import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from 'react-native';

import type { CommitteeTournamentDetail } from '@/api/committeeTournaments';
import { Check } from '@/components/icons';
import { buzz, LiveDot } from '@/components/match/Alive';
import { tournamentStatusLabel } from '@/components/tournament/TournamentStatusBadge';
import { AppText } from '@/components/ui/AppText';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { nextStep, STAGES } from '@/utils/tournamentStep';

export type Stage = (typeof STAGES)[number];

/** 0 to 1 as the header shrinks; jumps when the phone asks for less motion. */
function useShrink(compact: boolean): Animated.Value {
  const [shrink] = useState(() => new Animated.Value(compact ? 1 : 0));
  useEffect(() => {
    let gone = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (gone) return;
      // heights cannot use the native driver
      Animated.timing(shrink, { toValue: compact ? 1 : 0, duration: reduce ? 0 : 260, useNativeDriver: false }).start();
    });
    return () => {
      gone = true;
    };
  }, [compact, shrink]);
  return shrink;
}

/** Name, status, and the stages of the tournament: the only navigation on the page. */
export function StageHeader({
  tournament,
  selected,
  onSelect,
}: {
  tournament: CommitteeTournamentDetail;
  selected: Stage;
  onSelect: (stage: Stage) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const step = nextStep(tournament);
  // the matches need the room: only the stage tabs stay
  const compact = selected === 'matches';
  const shrink = useShrink(compact);
  const to = (open: number, closed: number) => shrink.interpolate({ inputRange: [0, 1], outputRange: [open, closed] });
  const collapsing = { maxHeight: to(48, 0), opacity: to(1, 0), overflow: 'hidden' as const };
  const current = step?.stage ?? -1;
  // a straight knockout has no group draw
  const stages = STAGES.filter((stage) => stage !== 'draw' || tournament.tournament_format !== 'knockout_only');

  return (
    <Animated.View style={[styles.card, { backgroundColor: colors.charcoal, padding: to(spacing.sm, spacing.xs) }]}>
      <Animated.View style={[styles.title, collapsing, { marginBottom: to(spacing.sm, 0) }]} aria-hidden={compact}>
        <AppText variant="h3" numberOfLines={1} color={colors.textOnDark} style={styles.flex}>
          {tournament.name}
        </AppText>
        {tournament.status === 'in_progress' ? <LiveDot /> : null}
        <AppText variant="captionBold" color={colors.primary}>
          {tournamentStatusLabel(t, tournament.status)}
        </AppText>
      </Animated.View>

      <View style={styles.road} accessibilityRole="tablist">
        {stages.map((stage, position) => {
          const index = STAGES.indexOf(stage);
          const done = index < current;
          const reached = done || index === current;
          const active = stage === selected;
          return (
            <Pressable
              key={stage}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                buzz();
                onSelect(stage);
              }}
              style={[styles.stage, active && { backgroundColor: colors.darkGray }]}
            >
              <Animated.View
                style={[
                  styles.mark,
                  { backgroundColor: reached ? colors.primary : 'transparent', borderColor: reached ? colors.primary : colors.textOnDark },
                  { height: to(24, 0), opacity: to(1, 0), borderWidth: to(1.5, 0), overflow: 'hidden' },
                ]}
              >
                {done ? (
                  <Check size={14} color={colors.textOnPrimary} strokeWidth={3} />
                ) : (
                  <AppText variant="captionBold" color={reached ? colors.textOnPrimary : colors.textOnDark}>
                    {position + 1}
                  </AppText>
                )}
              </Animated.View>
              <AppText variant="caption" align="center" numberOfLines={1} color={active ? colors.primary : colors.textOnDark}>
                {t(`committee.stage.${stage}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {step?.key ? (
        <Animated.View style={[collapsing, { marginTop: to(spacing.sm, 0) }]} aria-hidden={compact}>
          <AppText variant="captionBold" align="center" color={colors.textOnDark}>
            {t(`committee.next.${step.key}`)}
          </AppText>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { margin: spacing.sm, marginBottom: 0, borderRadius: radius.lg },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  road: { flexDirection: 'row', gap: spacing.xs },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44, paddingVertical: spacing.xs, borderRadius: radius.md },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
