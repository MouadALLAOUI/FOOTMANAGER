import { useTranslation } from 'react-i18next'
import Carousel from '../../components/Carousel'
import LiveMatchCard from './liveMatchCard'
import EmptyState from './emptyState'
import Reveal from './reveal'
import SectionHead from './sectionHead'

export default function LiveMatches({ matches, onEmptyAction }) {
  const { t } = useTranslation()

  return (
    <section id="live-matches" className="scroll-mt-24 bg-paper px-0 pt-14 text-ink dark:text-on-ink lg:pt-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <SectionHead index="01" title={t('matchesPage.live.title')} subtitle={t('matchesPage.live.subtitle')} />
        </Reveal>

        <Reveal className="mt-12">
          {matches.length > 0 ? (
            <Carousel step={448}>
              {matches.map((match) => (
                <LiveMatchCard key={match.id} match={match} />
              ))}
            </Carousel>
          ) : (
            <EmptyState variant="live" onAction={onEmptyAction} />
          )}
        </Reveal>
      </div>
    </section>
  )
}
