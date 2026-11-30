import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faLandmark, faTrophy, faUser, faUsers } from '@fortawesome/free-solid-svg-icons'
import Reveal from '../matches/reveal'
import ImageSlot from '../../components/public/ImageSlot'

const roles = [
  { key: 'players', icon: faUser },
  { key: 'managers', icon: faUsers },
  { key: 'owners', icon: faLandmark },
  { key: 'committees', icon: faTrophy },
]

// Four roles as tabs: pick a role to read what the platform gives that user.
export default function AboutAudience() {
  const { t } = useTranslation()
  const data = t('about.audience.roles', { returnObjects: true }) || {}
  const [active, setActive] = useState('players')
  const current = data[active] || {}

  return (
    <section className="bg-paper-2 py-14 lg:py-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <header className="max-w-3xl">
            <h2 className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-4xl">{t('about.audience.title')}</h2>
            <p className="mt-4 text-base leading-relaxed text-muted lg:text-lg">{t('about.audience.subtitle')}</p>
          </header>
        </Reveal>

        <div role="tablist" aria-label={t('about.audience.title')} className="mt-12 grid gap-px bg-band sm:grid-cols-2 lg:grid-cols-4">
          {roles.map(({ key, icon }) => {
            const selected = active === key
            return (
              <button
                key={key}
                id={`role-tab-${key}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="role-panel"
                onClick={() => setActive(key)}
                className={`flex cursor-pointer items-center justify-between gap-4 p-6 text-start text-lg font-black transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime ${
                  selected ? 'bg-band text-lime' : 'bg-paper text-ink hover:bg-white dark:text-on-ink'
                }`}
              >
                {data[key]?.title}
                <FontAwesomeIcon icon={icon} className="size-6 shrink-0" aria-hidden="true" />
              </button>
            )
          })}
        </div>

        <div
          id="role-panel"
          role="tabpanel"
          aria-labelledby={`role-tab-${active}`}
          className="grid gap-10 border-b-[3px] border-ink bg-white p-6 lg:grid-cols-12 lg:items-center lg:p-6 dark:border-lime"
        >
          <div className="lg:col-span-6">
            <h3 className="text-4xl font-black text-ink dark:text-on-ink">{current.title}</h3>
            <p className="mt-5 text-lg leading-relaxed text-muted">{current.description}</p>
          </div>
          <ImageSlot variant="fans" className="aspect-[16/10] lg:col-span-6" />
        </div>
      </div>
    </section>
  )
}
