import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'
import { toast } from '../../components/ui/Toast/toastStore'
import { toastApiError } from '../../lib/errors'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

// Fans ask the featured tournament a question. Only questions an admin has approved are shown.
export default function FanQuestions() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const { data: tournament } = useApi(
    () => api.get('/v1/tournaments', { params: { per_page: 1 } }).then((r) => r.data?.data?.[0] ?? null),
    [],
  )

  const { data: questions, refetch } = useApi(
    () => (tournament ? api.get(`/v1/tournaments/${tournament.id}/questions`).then((r) => r.data?.data || []) : Promise.resolve([])),
    [tournament?.id ?? null],
  )

  if (!tournament) return null

  const submit = async (e) => {
    e.preventDefault()
    const q = text.trim()
    if (q.length < 8) {
      toast.error('اكتب سؤالاً من 8 أحرف على الأقل.')
      return
    }
    setBusy(true)
    try {
      const res = await api.post(`/v1/tournaments/${tournament.id}/questions`, { question: q })
      toast.success(res.data?.message || 'تم إرسال سؤالك.')
      setText('')
      refetch()
    } catch (err) {
      toastApiError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="fan-questions-title" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead index="04" title={`اسأل عن ${tournament.name}`} subtitle="الأسئلة تُنشر بعد مراجعة الإدارة." />
      </Reveal>

      <div className="mt-10 grid gap-px bg-line lg:grid-cols-12">
        <ul className="bg-surface lg:col-span-7">
          {(questions || []).length === 0 ? (
            <li className="p-7 text-base text-muted">لا توجد أسئلة منشورة بعد. كن أول من يسأل.</li>
          ) : (
            questions.map((q) => (
              <li key={q.id} className="border-b border-line p-6 text-lg font-black leading-snug text-ink last:border-b-0 dark:text-on-ink">
                {q.question}
              </li>
            ))
          )}
        </ul>

        <div className="bg-band p-7 text-on-ink lg:col-span-5 lg:p-9">
          {user ? (
            <form onSubmit={submit} className="space-y-4">
              <label htmlFor="fan-question" className="block text-lg font-black">
                سؤالك
              </label>
              <textarea
                id="fan-question"
                rows={4}
                maxLength={300}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="مثال: متى تبدأ مباراة الدور الثاني؟"
                className="w-full border-b-2 border-on-ink/50 bg-transparent p-2 text-base text-on-ink placeholder:text-on-ink/50 focus:border-lime focus:outline-none"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold tabular-nums text-on-ink/70">{text.length}/300</span>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-12 cursor-pointer bg-lime px-6 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  {busy ? 'جارٍ الإرسال…' : 'إرسال السؤال'}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-base font-bold text-on-ink/85">
              <Link to="/login" className="font-black text-lime underline underline-offset-4">
                سجّل الدخول
              </Link>{' '}
              لترسل سؤالاً عن البطولة.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
