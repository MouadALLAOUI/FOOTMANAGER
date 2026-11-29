import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, CheckCircle2, ChevronRight, Loader2, Shield, Zap, Hand, Settings, CircleDot } from 'lucide-react'
import api from '../../../api/client'
import { useAuth } from '../../../context/AuthContext'
import { useToast } from '../../../components/ui/Toast'
import SEO from '../../../components/system/SEO'
import { IconSlot } from '../../../components/ui/MatchIcons'

const POSITIONS = [
  { id: 'goalkeeper', label: 'حارس مرمى', icon: Hand },
  { id: 'defender', label: 'مدافع', icon: Shield },
  { id: 'midfielder', label: 'خط وسط', icon: Settings },
  { id: 'forward', label: 'مهاجم', icon: CircleDot },
]

const inputCls =
  'h-12 w-full rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#101211] px-4 text-sm font-bold text-ink dark:text-on-ink placeholder:text-slate-400 outline-none transition-colors focus:border-lime focus:ring-2 focus:ring-lime/40'
const labelCls = 'block text-xs font-black text-ink dark:text-on-ink'

export default function PlayerRegisterPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { persist } = useAuth()
  const fileInputRef = useRef(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [position, setPosition] = useState('midfielder')
  const [age, setAge] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [customPin, setCustomPin] = useState('')
  const [loading, setLoading] = useState(false)

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب ألا يتجاوز 5 ميجابايت')
      return
    }
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onload = () => setAvatarPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('يرجى إدخال اسم اللاعب')
      return
    }

    const cleanPhone = phone.trim().replace(/\s+/g, '')
    if (!cleanPhone) {
      toast.error('يرجى إدخال رقم الهاتف للتواصل')
      return
    }

    if (customPin && customPin.trim().length < 8) {
      toast.error('كلمة المرور الخاصة يجب أن تكون 8 أحرف على الأقل')
      return
    }

    const ageNum = parseInt(age, 10)
    const currentYear = new Date().getFullYear()
    const birthYear = ageNum && ageNum >= 10 && ageNum <= 65 ? currentYear - ageNum : null

    const generatedPassword = customPin.trim() ? customPin.trim() : `Player_${Math.random().toString(36).slice(2, 10)}!9`

    setLoading(true)
    try {
      const res = await api.post('/register-player', {
        name: name.trim(),
        phone: cleanPhone,
        position,
        is_whatsapp: true,
        password: generatedPassword,
        birth_year: birthYear,
      })
      const data = res.data

      if (avatarFile && data?.token) {
        try {
          const avatarForm = new FormData()
          avatarForm.append('avatar', avatarFile)
          await api.post('/me/avatar', avatarForm, {
            headers: {
              Authorization: `Bearer ${data.token}`,
              'Content-Type': 'multipart/form-data',
            },
          })
        } catch (avatarErr) {
          console.warn('Avatar upload deferred:', avatarErr)
        }
      }

      if (data?.token && data?.user && persist) {
        persist(data.token, data.user)
      } else if (data?.token) {
        localStorage.setItem('auth_token', data.token)
        if (data.user) localStorage.setItem('auth_user', JSON.stringify(data.user))
      }

      toast.success('تم تسجيل ملفك كلاعب بنجاح! مرحباً بك في أجي نقصرو.')
      navigate('/player')
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.phone?.[0] ||
        err?.response?.data?.errors?.name?.[0] ||
        'حدث خطأ أثناء حفظ الملف الشخصي، يرجى التحقق من صحة البيانات'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-paper dark:bg-[#101211] text-ink dark:text-on-ink flex flex-col items-center justify-center px-4 py-8">
      <SEO
        title="سجّل كلاعب | أجي نقصرو"
        description="انضم كلاعب إلى منصة أجي نقصرو برقم هاتفك فقط، وأنشئ ملفك الرياضي للمشاركة في مباريات القرب والبطولات المحلية."
      />

      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-muted dark:text-[#B2B9B3] hover:text-ink dark:hover:text-on-ink transition-colors mb-4"
        >
          <ChevronRight className="size-4 rtl:rotate-0 ltr:rotate-180" />
          <span>العودة إلى الصفحة الرئيسية</span>
        </Link>

        <div className="rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-5 sm:p-7 shadow-sm">
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-black text-ink dark:text-on-ink tracking-tight">
              أنشئ ملفك كلاعب
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-semibold text-muted dark:text-[#B2B9B3]">
              ثلاث خطوات فقط، وتتلقى دعوات المباريات مباشرة.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. الاسم */}
            <div className="space-y-1.5">
              <label htmlFor="player-name" className={labelCls}>
                اسم اللاعب <span className="text-rose-500">*</span>
              </label>
              <input
                id="player-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: يوسف الإدريسي"
                className={inputCls}
              />
            </div>

            {/* 2. الهاتف */}
            <div className="space-y-1.5">
              <label htmlFor="player-phone" className={labelCls}>
                رقم الهاتف (واتساب) <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-stretch" dir="ltr">
                <div className="flex items-center gap-1.5 border border-e-0 border-line dark:border-[#303832] bg-slate-100 dark:bg-[#252B27] px-3 h-12 rounded-s-2xl text-xs font-bold text-ink dark:text-on-ink select-none">
                  <span className="text-base" role="img" aria-label="علم المغرب">🇲🇦</span>
                  <span>+212</span>
                </div>
                <input
                  id="player-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  className="h-12 min-w-0 flex-1 rounded-e-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#101211] px-4 text-sm font-bold text-ink dark:text-on-ink placeholder:text-slate-400 outline-none transition-colors focus:border-lime focus:ring-2 focus:ring-lime/40"
                />
              </div>
            </div>

            {/* 3. المركز */}
            <div className="space-y-2">
              <span className={`${labelCls} block`}>
                المركز المفضل <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {POSITIONS.map((pos) => {
                  const isSelected = position === pos.id
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setPosition(pos.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-12 items-center gap-2.5 rounded-2xl p-3 text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-2 border-lime bg-lime/15 text-ink dark:text-on-ink'
                          : 'border border-line dark:border-[#303832] bg-paper dark:bg-[#101211] text-muted dark:text-[#B2B9B3] hover:border-slate-400'
                      }`}
                    >
                      <span className="shrink-0" aria-hidden="true">
                        <IconSlot icon={pos.icon} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-black">{pos.label}</span>
                      {isSelected && <CheckCircle2 className="size-4 shrink-0 text-lime-ink dark:text-lime" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* تفاصيل اختيارية (مغلقة افتراضياً لتسريع التسجيل) */}
            <details className="group rounded-2xl border border-line dark:border-[#303832] bg-paper/60 dark:bg-[#101211]/60 p-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-xs font-black text-ink dark:text-on-ink">
                <span>تفاصيل إضافية (اختيارية)</span>
                <span className="text-muted transition-transform group-open:rotate-45 text-lg leading-none">+</span>
              </summary>

              <div className="mt-4 space-y-5">
                <div className="flex flex-col items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                    id="player-avatar-input"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="relative size-20 cursor-pointer rounded-full border-2 border-dashed border-lime bg-white dark:bg-[#1B201D] transition-transform hover:scale-105 active:scale-95"
                    aria-label="اختيار الصورة الشخصية"
                  >
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="معاينة الصورة" className="size-full rounded-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center rounded-full text-muted">
                        <Camera className="size-6" />
                      </span>
                    )}
                  </button>
                  <span className="mt-1.5 text-[11px] font-bold text-muted dark:text-[#B2B9B3]">الصورة الشخصية</span>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="player-age" className={labelCls}>العمر (بالسنوات)</label>
                  <input
                    id="player-age"
                    type="number"
                    min="10"
                    max="65"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="مثال: 24"
                    className={inputCls}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="player-pin" className={labelCls}>كلمة مرور خاصة (8 أحرف على الأقل)</label>
                  <input
                    id="player-pin"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={customPin}
                    onChange={(e) => setCustomPin(e.target.value)}
                    placeholder="اتركها فارغة لإنشاء كلمة مرور تلقائياً"
                    className={inputCls}
                  />
                  <p className="text-[11px] text-muted dark:text-[#B2B9B3]">
                    إذا تركتها فارغة سنحفظ حسابك تلقائياً وبأمان.
                  </p>
                </div>
              </div>
            </details>

            <button
              type="submit"
              disabled={loading}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-lime dark:bg-[#D0FF38] text-lime-ink font-black text-sm shadow-sm transition-[color,background-color,opacity,transform] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  <span>جاري حفظ الملف الشخصي...</span>
                </>
              ) : (
                <>
                  <Zap className="size-4" />
                  <span>انضم الآن</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-line dark:border-[#303832] pt-4 text-center">
            <p className="text-[11px] font-semibold text-muted dark:text-[#B2B9B3]">
              لديك حساب بالفعل؟{' '}
              <Link to="/login" className="font-black text-ink dark:text-on-ink underline underline-offset-4 hover:text-lime-ink dark:hover:text-lime">
                تسجيل الدخول
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
