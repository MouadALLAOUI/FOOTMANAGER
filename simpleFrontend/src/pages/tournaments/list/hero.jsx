import { useTranslation } from 'react-i18next'
import { ArrowDown, Trophy } from 'lucide-react'
import CountUp from '../../../components/public/CountUp'
import ImageSlot from '../../../components/public/ImageSlot'

// Hero: an ink band with a large headline, live counters and a scrolling ticker of tournament names.
export default function TournamentsHero({ stats, names = [] }) {
  const { t, i18n } = useTranslation()

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const counters = [
    { key: 'statTournaments', value: stats?.total, fallback: 'إجمالي البطولات' },
    { key: 'statUpcoming', value: stats?.upcoming, fallback: 'بطولات قادمة' },
    { key: 'statOpen', value: stats?.open, fallback: 'التسجيل مفتوح' },
  ]

  return (
    <header className="relative overflow-hidden bg-band text-on-ink">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 pb-12 pt-24 sm:px-8 lg:grid-cols-12 lg:items-end lg:gap-14 lg:pb-20 lg:pt-36">
        <div className="lg:col-span-7">
          <p className="text-sm font-bold text-lime">{t('public.tournaments.hero.eyebrow', 'دليل بطولات ودوريات كرة القدم بالمغرب')}</p>
          <h1 className="mt-4 text-[2.6rem] font-black leading-[1.05] sm:text-6xl lg:text-8xl">
            <span className="block">{t('public.tournaments.hero.titleLine1', 'منصة بطولات ودوريات')}</span>
            <span className="mt-2 inline-block bg-lime px-3 pb-1 text-lime-ink">
              {t('public.tournaments.hero.titleLine2', 'كرة القدم في المغرب')}
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-on-ink/80 sm:text-base lg:text-lg">
            {t(
              'public.tournaments.hero.subtitle',
              'اكتشف دوريات الأحياء وبطولات الهواة عبر مدن المملكة. تابع نتائج المباريات المباشرة، المجموعات، والترتيب المباشر أو نظّم بطولتك باحترافية كاملة.',
            )}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => scrollTo('tournaments-directory')}
              className="flex h-14 cursor-pointer items-center justify-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <ArrowDown className="size-5" aria-hidden="true" />
              {t('public.tournaments.hero.explore', 'استكشف البطولات')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('organizer-section')}
              className="flex h-14 cursor-pointer items-center justify-center gap-3 border-2 border-on-ink/40 px-8 text-base font-black text-on-ink transition-[transform,border-color,color] duration-300 hover:-translate-y-0.5 hover:border-lime hover:text-lime motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <Trophy className="size-5" aria-hidden="true" />
              {t('public.tournaments.hero.organize', 'نظّم بطولتك معنا')}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <dl className="grid grid-cols-3 gap-px border border-on-ink/15 bg-on-ink/15">
            {counters.map((c) => (
              <div key={c.key} className="bg-band p-4 sm:p-6">
                <dt className="text-[11px] font-bold leading-tight text-on-ink/70 sm:text-xs">
                  {t(`public.tournaments.hero.${c.key}`, c.fallback)}
                </dt>
                <dd className="mt-2 text-3xl font-black sm:text-5xl">
                  <CountUp value={c.value} lang={i18n.language} />
                </dd>
              </div>
            ))}
          </dl>
          <ImageSlot className="mt-6 hidden aspect-[16/9] border-on-ink/30 bg-on-ink/5 text-on-ink/70 lg:flex" />
        </div>
      </div>

      {names.length > 0 && (
        <div className="overflow-hidden border-y border-on-ink/15 py-3" aria-hidden="true">
          <div className="animate-ticker-marquee gap-8 whitespace-nowrap text-base font-black text-on-ink/90">
            {[...names, ...names].map((n, i) => (
              <span key={i} className="flex items-center gap-8">
                {n}
                <span className="size-2 bg-lime" />
              </span>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
