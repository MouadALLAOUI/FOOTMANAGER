import TournamentSection from './TournamentSection'
import TeamsTab from '../tournaments/teamsTab'

// Teams: registered clubs, their logos, players and timing in one place.
export default function TeamsPage() {
  return (
    <TournamentSection
      title="الفرق المشاركة"
      subtitle="الفرق المسجلة في البطولة، وإدارة شعاراتها ولاعبيها وأوقات لعبها."
      render={(props) => <TeamsTab {...props} />}
    />
  )
}
