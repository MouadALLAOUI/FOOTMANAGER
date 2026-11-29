import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowDown, faUserPlus } from '@fortawesome/free-solid-svg-icons'

export default function AboutHero() {
  const { t } = useTranslation()

  const explore = () => {
    document.getElementById('about-who')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative flex flex-col overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-full overflow-hidden rounded-b-[60px] bg-slate-950 sm:rounded-b-[70px] lg:rounded-b-[90px]">
        <img
          src="/backgrounds/hero_section_bg.jpeg"
          alt=""
          fetchPriority="high"
          decoding="async"
          className="size-full object-cover"
        />
        <div className="absolute inset-0 bg-black/65" />
        <div className="absolute -top-32 start-1/4 size-[30rem] rounded-full bg-green-500/10 blur-[120px]" />
        <div className="absolute bottom-0 end-[-120px] size-[26rem] rounded-full bg-emerald-400/10 blur-[110px]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pb-24 pt-36 text-center lg:pt-44">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-green-300 ring-1 ring-white/20 backdrop-blur-sm">
          <FontAwesomeIcon icon={faUserPlus} className="size-3.5" />
          {t('about.hero.badge')}
        </span>

        <h1 className="mt-7 text-4xl leading-snug font-black text-white drop-shadow-lg sm:text-5xl md:text-6xl">
          {t('about.hero.title1')}
          <br />
          <span className="text-green-500">{t('about.hero.title2')}</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
          {t('about.hero.subtitle')}
        </p>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            to="/register"
            className="btn-ripple flex h-[56px] items-center gap-2.5 rounded-2xl bg-lime px-8 text-sm font-bold text-lime-ink shadow-[0_16px_40px_rgba(22,163,74,0.45)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:bg-green-400 hover:shadow-[0_22px_55px_rgba(22,163,74,0.6)] active:translate-y-0"
          >
            <FontAwesomeIcon icon={faUserPlus} className="size-5" />
            {t('about.hero.ctaJoin')}
          </Link>
          <button
            type="button"
            onClick={explore}
            className="flex h-[56px] items-center gap-2.5 rounded-2xl border border-white/25 px-8 text-sm font-bold text-white backdrop-blur-sm transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-green-400 hover:text-green-300 active:translate-y-0"
          >
            <FontAwesomeIcon icon={faArrowDown} className="size-5" />
            {t('about.hero.ctaExplore')}
          </button>
        </div>
      </div>
    </section>
  )
}
