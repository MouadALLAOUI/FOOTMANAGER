import { useTranslation } from 'react-i18next'
import { BarChart3, CalendarCheck, Share2, UserCheck } from 'lucide-react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons'
import Reveal from '../../matches/reveal'

const FEATURES = [
  {
    icon: CalendarCheck,
    titleKey: 'public.tournaments.organizerSection.feat1Title',
    descKey: 'public.tournaments.organizerSection.feat1Desc',
    titleFallback: 'جدولة ذكية للمباريات وتفادي التضارب',
    descFallback: 'برمجة آلية ومرنة للمجموعات والأدوار الإقصائية، مع مراعاة فترات راحة الفرق وتوفر الملاعب.',
  },
  {
    icon: BarChart3,
    titleKey: 'public.tournaments.organizerSection.feat2Title',
    descKey: 'public.tournaments.organizerSection.feat2Desc',
    titleFallback: 'ترتيب وإحصائيات آلية ولحظية',
    descFallback: 'احتساب تلقائي للنقاط، فارق الأهداف، المواجهات المباشرة، وقائمة الهدافين دون أي حسابات يدوية.',
  },
  {
    icon: UserCheck,
    titleKey: 'public.tournaments.organizerSection.feat3Title',
    descKey: 'public.tournaments.organizerSection.feat3Desc',
    titleFallback: 'تسجيل الفرق وإدارة قوائم اللاعبين',
    descFallback: 'استقبال طلبات المشاركة رقمياً، توثيق لوائح الفرق، وضبط أرقام اللاعبين وبطاقات الهوية بسهولة.',
  },
  {
    icon: Share2,
    titleKey: 'public.tournaments.organizerSection.feat4Title',
    descKey: 'public.tournaments.organizerSection.feat4Desc',
    titleFallback: 'ملخصات ورسومات جاهزة للواتساب',
    descFallback: 'تصدير صور احترافية لجدول الترتيب، مصفوفة النتائج، وبرنامج المباريات جاهزة للمشاركة الفورية.',
  },
]

// For clubs and committees: a band with four numbered features and one clear call.
export default function OrganizerSection() {
  const { t } = useTranslation()

  const defaultMessage = 'السلام عليكم، نود تنظيم بطولة كرة قدم عبر منصة أجي نقصرو، ونرغب في معرفة التفاصيل وكيفية البدء.'
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(defaultMessage)}`

  return (
    <section id="organizer-section" className="scroll-mt-24 bg-band text-on-ink" aria-labelledby="organizer-heading">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-24">
        <Reveal>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="text-sm font-bold text-lime">{t('public.tournaments.organizerSection.badge', 'للجمعيات واللجان المنظمة')}</p>
              <h2 id="organizer-heading" className="mt-4 text-4xl font-black leading-tight lg:text-6xl">
                {t('public.tournaments.organizerSection.title', 'نظّم دوريك أو بطولتك بكل احترافية عبر منصة أجي نقصرو')}
              </h2>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-on-ink/75 lg:text-lg">
                {t(
                  'public.tournaments.organizerSection.subtitle',
                  'نتكفل عنك بجميع التعقيدات اللوجستية: من برمجة المباريات وحساب الترتيب آلياً، إلى إدارة الفرق واللاعبين ومشاركة النتائج الفورية مع الجمهور والمشاركين.',
                )}
              </p>

              <div className="mt-10 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-14 items-center justify-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <FontAwesomeIcon icon={faWhatsapp} className="size-5" aria-hidden="true" />
                  <span>{t('public.tournaments.organizerSection.cta', 'تواصل معنا عبر واتساب لتنظيم بطولتك')}</span>
                </a>
              </div>
              <p className="mt-4 text-sm font-bold text-on-ink/60">
                {t('public.tournaments.organizerSection.ctaHint', 'فريقنا متاح للإجابة على استفساراتكم ومرافقتكم خطوة بخطوة')}
              </p>
            </div>

            <ol className="grid gap-px bg-on-ink/15 sm:grid-cols-2 lg:col-span-7">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon
                return (
                  <Reveal key={idx} delay={idx * 90}>
                    <li className="group h-full bg-band p-6 transition-colors duration-300 hover:bg-on-ink/5 motion-reduce:transition-none lg:p-8">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black tabular-nums text-on-ink/60">{String(idx + 1).padStart(2, '0')}</span>
                        <Icon className="size-6 text-lime" aria-hidden="true" />
                      </div>
                      <h3 className="mt-6 text-xl font-black leading-snug">{t(feat.titleKey, feat.titleFallback)}</h3>
                      <p className="mt-3 text-sm leading-relaxed text-on-ink/75">{t(feat.descKey, feat.descFallback)}</p>
                    </li>
                  </Reveal>
                )
              })}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
