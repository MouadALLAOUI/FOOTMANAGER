import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import GenieMascot from '../../components/mascot/GenieMascot'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

const FAQ_ITEMS = [
  {
    id: 1,
    question: 'كيف يمكنني حجز ملعب قرب في مدينتي بأفضل توقيت؟',
    answer:
      'العملية في غاية السهولة: توجّه إلى قسم "الملاعب"، حدد مدينتك والملعب الأنسب لفريقك، واختر التوقيت المتاح المناسب، ثم أكد الحجز فورياً دون الحاجة إلى التنقل المسبق أو الاتصالات الهاتفية المتكررة.',
  },
  {
    id: 2,
    question: 'كيف أسجل فريقي للمشاركة في البطولات والدوريات المحلية؟',
    answer:
      'انتقل إلى صفحة "البطولات"، واختر الدوري المفتوح للتسجيل في منطقتك، ثم اضغط على "طلب التسجيل". بمجرد اعتماد طلبك من قبل اللجنة المنظمة، يُدرج فريقك مباشرة في جدول المباريات والقرعة الرسمية.',
  },
  {
    id: 3,
    question: 'ماذا تقدم منصة أجي نقصرو للاعبين والفرق؟',
    answer:
      'ملف دائم لفريقك أو لملفك الشخصي كلاعب، وتصفح الملاعب والحجز فيها، ومتابعة النتائج المباشرة وترتيب الهدافين. سجّل كلاعب في دقيقة، وابدأ من حيث تريد.',
  },
  {
    id: 4,
    question: 'كيف يتم تحديث نتائج المباريات وترتيب الهدافين مباشرة؟',
    answer:
      'يتولى المنظمون والحكام المعتمدون إدخال أهداف المباراة ومجرياتها فور انتهائها عبر لوحة التحكم المخصصة، ويقوم النظام بتحديث جدول الترتيب والنقاط وإحصائيات أفضل اللاعبين بشكل آلي وفوري وبدقة تامة.',
  },
  {
    id: 5,
    question: 'كيف يمكنني تحدي فريق آخر في مباراة ودية؟',
    answer:
      'يمكنك إنشاء طلب مباراة جديدة في الملعب والتوقيت المناسبين لك، أو تصفح "حائط التحديات الرياضية" النشط والضغط على زر "قبول التحدي" لتنسيق تفاصيل اللقاء مباشرة مع الفريق المنافس.',
  },
]

// Common questions, answered by the genie. One answer open at a time.
export default function MascotFaq() {
  const [openId, setOpenId] = useState(1)

  return (
    <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="10"
          title="الأسئلة الشائعة وإرشادات المنصة"
          subtitle="كل ما تحتاج لمعرفته حول حجز الملاعب، تنظيم المباريات، والمشاركة في البطولات المحلية."
          action={
            <div className="flex items-center gap-3" aria-hidden="true">
              <GenieMascot size={56} animated />
            </div>
          }
        />
      </Reveal>

      <ul className="mt-10 border-t-2 border-ink dark:border-lime" id="faq-heading-list">
        {FAQ_ITEMS.map((item, i) => {
          const isOpen = openId === item.id
          return (
            <Reveal key={item.id} delay={i * 60}>
              <li className="border-b border-line">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-6 py-5 text-start transition-colors duration-300 hover:text-ink focus-visible:outline-2 focus-visible:outline-lime motion-reduce:transition-none"
                >
                  <span className="text-lg font-black leading-snug text-ink dark:text-on-ink lg:text-2xl">{item.question}</span>
                  <span
                    className={`grid size-10 shrink-0 place-items-center transition-transform duration-300 motion-reduce:transition-none ${isOpen ? 'rotate-180 bg-lime text-lime-ink' : 'bg-paper-2 text-ink dark:text-on-ink'}`}
                    aria-hidden="true"
                  >
                    <ChevronDown className="size-5" />
                  </span>
                </button>
                {isOpen && (
                  <div className="pb-6 pe-16 text-base leading-relaxed text-muted">{item.answer}</div>
                )}
              </li>
            </Reveal>
          )
        })}
      </ul>
    </section>
  )
}
