import { useTranslation } from 'react-i18next'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import CountUp from '../../components/public/CountUp'

export default function AboutStats() {
  const { t, i18n } = useTranslation()
  const { data } = useApi(() => api.get('/v1/stats').then((r) => r.data))
  const values = data || {}

  const rows = [
    { key: 'teams', label: t('about.stats.teams') },
    { key: 'stadiums', label: t('about.stats.stadiums') },
    { key: 'matches', label: t('about.stats.matches') },
    { key: 'live_matches', label: t('about.stats.live') },
  ]

  return (
    <section className="border-b-[3px] border-ink bg-paper py-20 dark:border-lime lg:py-28">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 lg:grid-cols-12">
        <header className="lg:col-span-4">
          <h2 className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-5xl">{t('about.stats.title')}</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted lg:text-base">{t('about.stats.subtitle')}</p>
        </header>

        <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:col-span-8">
          {rows.map(({ key, label }) => (
            <div key={key} className="bg-paper p-6 lg:p-10">
              <dt className="text-sm font-bold text-muted">{label}</dt>
              <dd className="mt-3 text-5xl font-black text-ink dark:text-on-ink lg:text-7xl">
                <CountUp value={values[key]} lang={i18n.language} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
