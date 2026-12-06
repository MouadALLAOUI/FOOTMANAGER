import { HomeShell } from '@/components/home/HomeShell';
import { CommitteeTournaments } from '@/components/tournament/CommitteeTournaments';

export default function CommitteeHome(): React.JSX.Element {
  return (
    <HomeShell quickActions={[]}>
      <CommitteeTournaments />
    </HomeShell>
  );
}
