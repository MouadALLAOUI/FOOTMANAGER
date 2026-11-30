import { useTranslation } from 'react-i18next'
import EmptyState from './emptyState'
import Reveal from './reveal'
import TeamCard from './teamCard'
import SectionHead from './sectionHead'

export default function OpponentTeams({ teams, onEmptyAction, onChallenge }) {
  const { t } = useTranslation()

  return (
    <section id="opponent-teams" className="scroll-mt-24 bg-paper pb-14 pt-14 text-ink dark:text-on-ink lg:pb-14 lg:pt-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <SectionHead index="03" title={t('matchesPage.teams.title')} subtitle={t('matchesPage.teams.subtitle')} />
        </Reveal>

        <Reveal className="mt-12">
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
              {teams.map((team) => (
                <TeamCard key={team.id} team={team} onChallenge={onChallenge} />
              ))}
            </div>
          ) : (
            <EmptyState variant="teams" onAction={onEmptyAction} />
          )}
        </Reveal>
      </div>
    </section>
  )
}
