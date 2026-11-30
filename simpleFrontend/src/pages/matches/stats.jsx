import { useTranslation } from 'react-i18next'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import CountUp from '../../components/public/CountUp'
import Reveal from './reveal'

const items = [
  { key: 'matches', field: 'matches' },
  { key: 'teams', field: 'teams' },
  { key: 'players', field: 'players' },
  { key: 'upcoming', field: 'upcoming_matches' },
]

export default function CommunityStats() {
  const { t, i18n } = useTranslation()
  const { data } = useApi(() => api.get('/v1/stats').then((r) => r.data))

  return (
    <section className="bg-paper py-16 lg:py-20">
      <div className="mx-auto max-w-[1400px] px-6">
        <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
          {items.map(({ key, field }, i) => (
            <div key={key} className="h-full bg-white p-6 lg:p-10">
              <dt className="text-sm font-bold text-muted">{t(`matchesPage.stats.${key}.label`)}</dt>
              <dd className="mt-4 text-5xl font-black text-ink lg:text-6xl dark:text-lime">
                <CountUp value={data?.[field]} lang={i18n.language} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
