import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'
import { toast } from '../../components/ui/Toast/toastStore'
import { toastApiError } from '../../lib/errors'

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
    <section aria-labelledby="fan-questions-title" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h2 id="fan-questions-title" className="text-xl font-black text-ink dark:text-on-ink sm:text-2xl">
        اسأل عن {tournament.name}
      </h2>
      <p className="mt-1 text-sm text-muted dark:text-[#B2B9B3]">الأسئلة تُنشر بعد مراجعة الإدارة.</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <ul className="space-y-2">
          {(questions || []).length === 0 ? (
            <li className="rounded-2xl border border-line bg-white p-5 text-sm text-muted dark:border-[#303832] dark:bg-[#1B201D] dark:text-[#B2B9B3]">
              لا توجد أسئلة منشورة بعد. كن أول من يسأل.
            </li>
          ) : (
            questions.map((q) => (
              <li key={q.id} className="rounded-2xl border border-line bg-white p-4 text-sm font-bold text-ink dark:border-[#303832] dark:bg-[#1B201D] dark:text-on-ink">
                {q.question}
              </li>
            ))
          )}
        </ul>

        <div className="rounded-2xl border border-line bg-white p-5 dark:border-[#303832] dark:bg-[#1B201D]">
          {user ? (
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="fan-question" className="block text-sm font-black text-ink dark:text-on-ink">
                سؤالك
              </label>
              <textarea
                id="fan-question"
                rows={3}
                maxLength={300}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="مثال: متى تبدأ مباراة الدور الثاني؟"
                className="w-full rounded-xl border border-line bg-white p-3 text-sm text-ink focus:border-ink focus:outline-none dark:border-[#303832] dark:bg-[#252B27] dark:text-on-ink"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted dark:text-[#B2B9B3]">{text.length}/300</span>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-11 cursor-pointer rounded-xl bg-lime px-5 text-sm font-black text-lime-ink disabled:opacity-60"
                >
                  {busy ? 'جارٍ الإرسال…' : 'إرسال السؤال'}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm font-bold text-muted dark:text-[#B2B9B3]">
              <Link to="/login" className="font-black text-ink underline underline-offset-4 dark:text-on-ink">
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
