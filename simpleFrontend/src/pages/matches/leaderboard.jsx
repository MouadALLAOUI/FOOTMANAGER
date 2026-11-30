import { useTranslation } from 'react-i18next'
import LeaderboardRow from './leaderboardRow'
import Reveal from './reveal'
import SectionHead from './sectionHead'

const gridClass =
  'grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 md:grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1fr)_88px_88px_88px_96px] md:gap-4 md:px-6'

export default function Leaderboard({ rows }) {
  const { t } = useTranslation()

  return (
    <section id="leaderboard" className="scroll-mt-24 bg-paper pb-14 pt-14 text-ink dark:text-on-ink lg:pb-14 lg:pt-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <SectionHead index="04" title={t('matchesPage.leaderboard.title')} subtitle={t('matchesPage.leaderboard.subtitle')} />
        </Reveal>

        <Reveal className="mt-12">
          <div className="overflow-hidden border border-line bg-white text-ink dark:text-on-ink">
            <div className={`${gridClass} border-b-2 border-ink py-4 text-xs font-black text-muted dark:border-lime`}>
              <span>{t('matchesPage.leaderboard.rank')}</span>
              <span>{t('matchesPage.leaderboard.team')}</span>
              <span className="hidden md:block">{t('matchesPage.leaderboard.city')}</span>
              <span className="hidden text-center md:block">{t('matchesPage.leaderboard.played')}</span>
              <span className="hidden text-center md:block">{t('matchesPage.leaderboard.wins')}</span>
              <span className="hidden text-center md:block">{t('matchesPage.leaderboard.goals')}</span>
              <span className="text-center">{t('matchesPage.leaderboard.points')}</span>
            </div>

            {rows.map((row) => (
              <LeaderboardRow key={row.id} row={row} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
