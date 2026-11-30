import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFacebook, faInstagram } from '@fortawesome/free-brands-svg-icons'
import { useSocialLinks } from '../../lib/socialLinks'
import Reveal from '../matches/reveal'

export default function CommunityBanner() {
  const { t } = useTranslation()
  const socialLinks = useSocialLinks()

  return (
    <section aria-labelledby="community-banner-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <div className="grid gap-8 border-t-[3px] border-ink pt-10 lg:grid-cols-12 lg:items-end dark:border-lime">
          <div className="lg:col-span-7">
            <h2 id="community-banner-heading" className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-6xl">
              {t('landing.footer.banner.title')}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted lg:text-lg">
              {t('landing.footer.banner.subtitle')}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
            {socialLinks.facebook && (
              <a
                href={socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-14 items-center justify-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                <FontAwesomeIcon icon={faFacebook} className="size-5" aria-hidden="true" />
                <span>{t('landing.footer.banner.facebook')}</span>
              </a>
            )}
            {socialLinks.instagram && (
              <a
                href={socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-14 items-center justify-center gap-3 border-2 border-ink px-8 text-base font-black text-ink transition-colors duration-300 hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime dark:border-on-ink dark:text-on-ink dark:hover:bg-on-ink dark:hover:text-band motion-reduce:transition-none"
              >
                <FontAwesomeIcon icon={faInstagram} className="size-5" aria-hidden="true" />
                <span>{t('landing.footer.banner.instagram')}</span>
              </a>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
