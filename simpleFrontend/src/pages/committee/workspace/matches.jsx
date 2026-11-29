import TournamentSection from './TournamentSection'
import FixturesTab from '../tournaments/fixturesTab'

// Matches: every match of the tournament, with full control per match.
export default function MatchesPage() {
  return (
    <TournamentSection
      title="المباريات"
      subtitle="برمجة المباريات ومتابعتها والتحكم في كل مباراة على حدة."
      render={(props) => <FixturesTab {...props} />}
    />
  )
}
