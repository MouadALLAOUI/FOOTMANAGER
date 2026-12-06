import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useCommitteeTournaments } from '@/api/committeeTournaments';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';
import { Trophy } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { TournamentTile } from '@/components/tournament/TournamentTile';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { CardGrid } from '@/components/ui/TileCard';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing } from '@/theme/spacing';

/** Dashboard block: start a tournament, or jump back into one. Running ones come first. */
export function CommitteeTournaments(): React.JSX.Element {
  const { t } = useI18n();
  const router = useRouter();
  const query = useCommitteeTournaments();
  const rank = (status: string) => ['in_progress', 'registration_closed', 'open_for_registration', 'draft'].indexOf(status) >>> 0;
  const list = [...(query.data?.data ?? [])].sort((a, b) => rank(a.status) - rank(b.status));

  return (
    <View style={styles.block}>
      <Button
        title={t('committee.form.new')}
        onPress={() => {
          buzz();
          router.push('/(committee)/tournaments/new');
        }}
        fullWidth
      />
      {query.isLoading ? (
        <Loading variant="inline" />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : list.length === 0 ? (
        <AppText variant="body" muted align="center">
          {t('committee.home.empty')}
        </AppText>
      ) : (
        <>
          <SectionTitleBanner title={t('committee.home.mine')} Icon={Trophy} />
          <CardGrid>
            {list.slice(0, 8).map((item) => (
              <TournamentTile key={item.id} item={item} />
            ))}
          </CardGrid>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
});
