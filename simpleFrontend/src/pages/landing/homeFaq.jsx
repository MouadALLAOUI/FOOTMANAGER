import { Link } from 'react-router-dom'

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
    <section aria-labelledby="home-faq-title" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="home-faq-title" className="text-xl font-black text-ink dark:text-on-ink sm:text-2xl">
          أسئلة سريعة
        </h2>
        <Link to="/faq" className="text-sm font-black text-ink underline underline-offset-4 dark:text-on-ink">
          كل الأسئلة
        </Link>
      </div>
      <dl className="mt-5 grid gap-3 md:grid-cols-3">
        {QUESTIONS.map((item) => (
          <div key={item.q} className="rounded-2xl border border-line bg-white p-5 dark:border-[#303832] dark:bg-[#1B201D]">
            <dt className="text-sm font-black text-ink dark:text-on-ink">{item.q}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-muted dark:text-[#B2B9B3]">{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
