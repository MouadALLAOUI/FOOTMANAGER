import { useRouter } from 'expo-router';

import type { CommitteeTournament } from '@/api/committeeTournaments';
import { TournamentCover } from '@/components/art/variants';
import { tournamentStatusLabel } from '@/components/tournament/TournamentStatusBadge';
import { TileCard } from '@/components/ui/TileCard';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

/** A tournament of the committee's own; a running one is dark with a lime tag. */
export function TournamentTile({ item }: { item: CommitteeTournament }): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const live = item.status === 'in_progress';

  return (
    <TileCard
      title={item.name}
      placeholder={<TournamentCover id={item.id} cover={item.cover_url} logo={item.logo_url} />}
      lines={[item.start_date ? formatDate(item.start_date, { day: 'numeric', month: 'short', year: 'numeric' }) : null, item.location]}
      tag={{ label: tournamentStatusLabel(t, item.status), color: live ? colors.primary : colors.bgMuted, ink: live ? colors.textOnPrimary : colors.text }}
      dark={live}
      onPress={() => router.push({ pathname: '/(committee)/tournaments/[id]', params: { id: String(item.id) } })}
    />
  );
}
