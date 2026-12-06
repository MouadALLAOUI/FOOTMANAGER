import { StyleSheet, View } from 'react-native';

import { Shield } from '@/components/icons';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/spacing';

export interface CrestTeam {
  id?: number;
  name: string;
  logo_url?: string | null;
}

/** The team's crest, or its first letter until one is uploaded. */
export function Crest({ team, size }: { team: CrestTeam | null | undefined; size: number }): React.JSX.Element {
  const { colors } = useTheme();
  if (team?.logo_url) return <TeamLogo logoUrl={team.logo_url} size={size} />;
  return (
    // a shield of our own colours, so a team without a logo still has a crest and not a box
    <View style={[styles.letter, { width: size, height: size }]}>
      <Shield size={size} color={colors.charcoal} fill={colors.charcoal} />
      <View style={styles.initial}>
        <AppText variant={size >= 56 ? 'h2' : 'bodyBold'} color={colors.primary}>
          {team?.name.trim().charAt(0) ?? '?'}
        </AppText>
      </View>
    </View>
  );
}

/** How a team is always shown: the crest on top, the name under it. */
export function TeamBadge({
  team,
  size = 56,
  color,
  fallback = '?',
}: {
  team: CrestTeam | null | undefined;
  size?: number;
  /** name colour, for dark or coloured backgrounds */
  color?: string;
  /** shown while the place is still empty */
  fallback?: string;
}): React.JSX.Element {
  return (
    <View style={styles.badge}>
      <Crest team={team} size={size} />
      <AppText variant="captionBold" align="center" numberOfLines={2} color={color}>
        {team?.name ?? fallback}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  letter: { alignItems: 'center', justifyContent: 'center' },
  initial: { position: 'absolute' },
  badge: { alignItems: 'center', gap: spacing.xs, alignSelf: 'stretch' },
});
