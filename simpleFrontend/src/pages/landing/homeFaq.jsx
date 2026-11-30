import { Link } from 'react-router-dom'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

const QUESTIONS = [
  {
    q: 'هل أحتاج إلى حساب لمتابعة البطولات والمباريات؟',
    a: 'لا. صفحات البطولات والمباريات والنتائج مفتوحة للجميع. الحساب مطلوب فقط لتسجيل فريقك أو لإدارة بطولة.',
  },
  {
    q: 'كيف أنظّم بطولة؟',
    a: 'سجّل كلجنة بطولة، ثم أنشئ البطولة وأضف الفرق والمباريات من لوحة اللجنة.',
  },
  {
    q: 'كيف أحجز ملعباً؟',
    a: 'افتح صفحة الملاعب، واختر الملعب واليوم والساعة، ثم أكّد الحجز.',
  },
]

// Three questions a newcomer asks first, answered in place.
export default function HomeFaq() {
  return (
    <section aria-labelledby="home-faq-title" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="03"
          title="أسئلة سريعة"
          action={
            <Link to="/faq" className="text-base font-black text-ink underline underline-offset-4 dark:text-on-ink">
              كل الأسئلة
            </Link>
          }
        />
      </Reveal>
      <dl className="mt-10 grid gap-px bg-line md:grid-cols-3">
        {QUESTIONS.map((item, i) => (
          <Reveal key={item.q} delay={i * 80} className="h-full">
            <div className="h-full bg-surface p-7">
              <dt className="text-lg font-black leading-snug text-ink dark:text-on-ink">{item.q}</dt>
              <dd className="mt-3 text-base leading-relaxed text-muted">{item.a}</dd>
            </div>
          </Reveal>
        ))}
      </dl>
    </section>
  )
}
