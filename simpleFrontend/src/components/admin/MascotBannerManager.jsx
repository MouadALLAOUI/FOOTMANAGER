import { useState, useEffect } from 'react'
import { Sparkles, MessageSquare, Save, RotateCcw, CheckCircle2, Megaphone, Shield, User, Eye } from 'lucide-react'
import { Card, Button, Input, Toggle } from './ui'
import GenieMascot from '../mascot/GenieMascot'
import {
  DEFAULT_MASCOT_SETTINGS,
  getMascotSettings,
  saveMascotSettings,
} from '../../utils/mascotSettings'

const PREVIEWS = [
  { id: 'ticker', label: 'الشريط' },
  { id: 'banner', label: 'البانر' },
  { id: 'mascot', label: 'الجني' },
]

const TEXTAREA =
  'w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-sm font-bold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-hidden'

// A labelled block inside a settings section.
function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-600">{label}</label>
      {children}
    </div>
  )
}

// One settings section (banner or mascot) with its on/off switch.
function Section({ icon: Icon, title, enabled, onToggle, children }) {
  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <header className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 items-center gap-2 text-sm font-black text-slate-800">
          <Icon className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span className="truncate">{title}</span>
        </h3>
        <label className="flex shrink-0 items-center gap-2 text-xs font-bold text-slate-500">
          <span>{enabled ? 'مُفعّل' : 'مُعطّل'}</span>
          <Toggle checked={enabled} onChange={onToggle} />
        </label>
      </header>
      {children}
    </section>
  )
}

export default function MascotBannerManager() {
  const [form, setForm] = useState(getMascotSettings)
  const [saved, setSaved] = useState(false)
  const [previewId, setPreviewId] = useState('banner')

  useEffect(() => {
    setForm(getMascotSettings())
  }, [])

  const handleChange = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }))
    setSaved(false)
  }

  const handleSave = () => {
    saveMascotSettings(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleReset = () => {
    setForm(DEFAULT_MASCOT_SETTINGS)
    saveMascotSettings(DEFAULT_MASCOT_SETTINGS)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <Card className="space-y-5 border border-emerald-500/30 bg-white p-4 shadow-xl sm:p-6">
      {/* Header: title, then actions that fill the width on phones */}
      <header className="space-y-4 border-b border-slate-200/80 pb-5">
        <div className="flex items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-600">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-black text-slate-900">البانر والمساعد الذكي</h2>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                مباشر
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              نصوص البانر العلوي وفقاعة الجني وأزرار التسجيل السريع.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="outline" size="sm" onClick={handleReset} title="استعادة النصوص الافتراضية" className="min-h-11">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>الافتراضي</span>
          </Button>
          <Button size="sm" onClick={handleSave} className="min-h-11 bg-emerald-600 hover:bg-emerald-700">
            <Save className="size-3.5" aria-hidden="true" />
            <span>حفظ</span>
          </Button>
        </div>
      </header>

      {saved && (
        <div role="status" className="fade-in flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold leading-relaxed text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>تم الحفظ وتطبيقه فوراً على الموقع والمساعد الذكي.</span>
        </div>
      )}

      {/* Editors: one column on phones, two on desktop */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          icon={Megaphone}
          title="البانر الترحيبي أعلى الموقع"
          enabled={Boolean(form.banner_enabled)}
          onToggle={(v) => handleChange('banner_enabled', v)}
        >
          <Field label="نص البانر">
            <textarea
              rows={3}
              value={form.banner_text || ''}
              onChange={(e) => handleChange('banner_text', e.target.value)}
              placeholder="نص البانر العلوي..."
              className={TEXTAREA}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="زر تسجيل اللاعب">
              <Input
                value={form.banner_player_btn || ''}
                onChange={(e) => handleChange('banner_player_btn', e.target.value)}
                placeholder="سجّل كلاعب..."
                className="min-h-11"
              />
            </Field>
            <Field label="زر تسجيل المسير">
              <Input
                value={form.banner_manager_btn || ''}
                onChange={(e) => handleChange('banner_manager_btn', e.target.value)}
                placeholder="سجّل كمسير فريق..."
                className="min-h-11"
              />
            </Field>
          </div>
        </Section>

        <Section
          icon={MessageSquare}
          title="فقاعات المساعد الذكي (الجني)"
          enabled={Boolean(form.mascot_enabled)}
          onToggle={(v) => handleChange('mascot_enabled', v)}
        >
          <Field label="رسالة الجني">
            <textarea
              rows={3}
              value={form.mascot_message || ''}
              onChange={(e) => handleChange('mascot_message', e.target.value)}
              placeholder="نص دعوة الجني للزوار..."
              className={TEXTAREA}
            />
          </Field>

          <Field label="النص الفرعي">
            <Input
              value={form.mascot_subtext || ''}
              onChange={(e) => handleChange('mascot_subtext', e.target.value)}
              placeholder="نص توجيهي إضافي..."
              className="min-h-11"
            />
          </Field>
        </Section>
      </div>

      {/* Live preview: segmented switch that fits a phone width */}
      <section className="space-y-3 rounded-3xl bg-slate-900 p-4 text-white sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-xs font-black text-emerald-400">
            <Eye className="size-4" aria-hidden="true" />
            معاينة مباشرة
          </h3>
          <div role="tablist" aria-label="نوع المعاينة" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-800 p-1">
            {PREVIEWS.map((item) => {
              const active = previewId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPreviewId(item.id)}
                  className={`min-h-9 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer ${
                    active ? 'bg-lime text-lime-ink' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        {previewId === 'ticker' && (
          <div className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0A161E] p-3">
            <div className="flex items-center gap-3">
              <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                عاجل ⚽
              </span>
              <p className="truncate text-xs font-bold text-slate-100">
                {form.ticker_text || '🏆 انطلاق التسجيل في دوري أبطال الأحياء 2026 | 🏟️ حجز ملاعب القرب متاح وفوري | ⚽ مباريات وتحديات ودية جديدة'}
              </p>
            </div>
          </div>
        )}

        {previewId === 'banner' && (
          <div className="rounded-2xl border border-emerald-900/60 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 p-4 text-center">
            <p className="mb-3 text-sm font-black leading-relaxed text-slate-100">
              {form.banner_text || DEFAULT_MASCOT_SETTINGS.banner_text}
            </p>
            <div className="flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
              <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-lime px-3 py-2 text-xs font-black text-lime-ink">
                <User className="size-3.5" aria-hidden="true" />
                {form.banner_player_btn || DEFAULT_MASCOT_SETTINGS.banner_player_btn}
              </span>
              <span className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-black text-emerald-400">
                <Shield className="size-3.5" aria-hidden="true" />
                {form.banner_manager_btn || DEFAULT_MASCOT_SETTINGS.banner_manager_btn}
              </span>
            </div>
          </div>
        )}

        {previewId === 'mascot' && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-[#0E1726] p-4">
            <GenieMascot size={42} animated />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-black text-emerald-400">المساعد الرياضي (الجني)</span>
                <span className="size-1 rounded-full bg-emerald-500" />
                <span className="text-[11px] text-slate-400">جاهز للمساعدة</span>
              </div>
              <p className="text-sm font-black leading-relaxed text-white">
                {form.mascot_message || DEFAULT_MASCOT_SETTINGS.mascot_message}
              </p>
              <p className="text-xs font-semibold text-slate-400">
                {form.mascot_subtext || DEFAULT_MASCOT_SETTINGS.mascot_subtext}
              </p>
            </div>
          </div>
        )}
      </section>
    </Card>
  )
}
