import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'

export default function PrivacyContact() {
  const { t } = useTranslation()

  return (
    <section className="bg-[#f6f7fb] pb-[120px] pt-4 lg:pb-[140px]">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-[26px] bg-slate-950 px-8 py-10 ring-1 ring-white/10 lg:flex-row lg:px-12">
          <div className="text-center lg:text-start">
            <h3 className="text-xl font-black text-white">{t('privacy.page.ctaTitle')}</h3>
            <p className="mt-1 text-sm text-slate-400">{t('privacy.page.ctaDesc')}</p>
          </div>
          <Link
            to="/contact"
            className="btn-ripple flex h-[52px] shrink-0 items-center gap-2.5 rounded-2xl bg-lime px-7 text-sm font-bold text-lime-ink shadow-[0_16px_40px_rgba(22,163,74,0.45)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:bg-green-400 active:translate-y-0"
          >
            <MessageCircle className="size-5" />
            {t('privacy.page.ctaButton')}
          </Link>
        </div>
      </div>
    </section>
  )
}
