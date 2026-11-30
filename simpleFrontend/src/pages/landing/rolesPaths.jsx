import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Landmark, Trophy, User, Users } from 'lucide-react'

// Four equal entry points, one per role. Each card leads to the sign-up route that exists for that role.
const ROLES = [
  {
    key: 'player',
    icon: User,
    to: '/signup/player',
    title: 'لاعب',
    description: 'ابحث عن مباراة أو فريق ينضم إليه، وتابع البطولات القريبة منك.',
  },
  {
    key: 'manager',
    icon: Users,
    to: '/signup/manager',
    title: 'مسيّر فريق',
    description: 'أضف فريقك، أرسل تحديات المباريات، وتابع ترتيبك.',
  },
  {
    key: 'owner',
    icon: Landmark,
    to: '/signup/owner',
    title: 'صاحب ملعب',
    description: 'اعرض ملعبك واستقبل الحجوزات وأدر المواعيد في مكان واحد.',
  },
  {
    key: 'committee',
    icon: Trophy,
    to: '/signup/committee',
    title: 'لجنة بطولة',
    description: 'أنشئ بطولتك، أدر التسجيل والفرق، وانشر المواعيد والنتائج.',
  },
]

export default function RolesPaths() {
  const { t } = useTranslation()

  return (
    <section aria-labelledby="roles-heading" className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 lg:py-20">
      <header className="max-w-2xl">
        <h2 id="roles-heading" className="text-3xl font-black leading-tight text-ink dark:text-on-ink lg:text-4xl">
          {t('landing.roles.title', 'ابدأ من دورك')}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted dark:text-[#B2B9B3] lg:text-base">
          {t('landing.roles.subtitle', 'كل طرف يجد مكانه وأدواته، واختر الدور الذي يناسبك.')}
        </p>
      </header>

      <ul className="mt-10 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4 dark:border-[#303832] dark:bg-[#303832]">
        {ROLES.map(({ key, icon: Icon, to, title, description }) => (
          <li key={key} className="bg-surface">
            <Link
              to={to}
              className="group flex h-full flex-col gap-5 p-6 text-ink transition-colors duration-300 hover:bg-lime/20 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none dark:text-on-ink"
            >
              <span className="grid size-12 place-items-center bg-band text-lime">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="text-xl font-black">{t(`landing.roles.${key}.title`, title)}</span>
              <span className="text-sm leading-relaxed text-muted dark:text-[#B2B9B3]">
                {t(`landing.roles.${key}.description`, description)}
              </span>
              <span className="mt-auto text-sm font-black underline-offset-4 group-hover:underline">
                {t('landing.roles.cta', 'ابدأ الآن')} ←
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
