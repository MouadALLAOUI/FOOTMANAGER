import TournamentSection from './TournamentSection'
import ContentTab from '../tournaments/contentTab'
import CommunicationTab from '../tournaments/communicationTab'

// Media: news, gallery, sponsors and partners, plus the contact messages.
export default function MediaPage() {
  return (
    <TournamentSection
      title="الإعلام والرعاة"
      subtitle="الأخبار والصور والرعاة الإعلاميون، وردود رسائل الجمهور."
      render={(props) => (
        <div className="space-y-8">
          <ContentTab tournament={props.tournament} refresh={props.refresh} />
          <CommunicationTab tournament={props.tournament} refresh={props.refresh} />
        </div>
      )}
    />
  )
}
