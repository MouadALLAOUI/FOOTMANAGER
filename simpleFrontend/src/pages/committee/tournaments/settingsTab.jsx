import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, RotateCcw, Check, Eye, EyeOff, ImagePlus, Lock, MapPin, Palette, Save, ScrollText, ShieldAlert, SlidersHorizontal, Trash2, Trophy, Unlock, Users, AlertTriangle } from 'lucide-react'
import api from '../../../api/client'
import { Button, Card, Field, FieldRow, Toggle, inputClass, selectClass } from '../../../components/dashboard/ui'
import { useToast } from '../../../components/ui/Toast'
import { ConfirmDialog, useConfirm } from '../../../components/ui/ConfirmDialog'
import { toastApiError } from '../../../lib/errors'

const modes = [
  { key: 'fixed', icon: Lock, label: 'committee.detail.modeFixed', desc: 'committee.detail.modeFixedDesc' },
  { key: 'free', icon: Unlock, label: 'committee.detail.modeFree', desc: 'committee.detail.modeFreeDesc' },
]

const formats = ['groups_knockout', 'groups_only', 'knockout_only', 'league', 'custom']

const cardAccumulationModes = ['disabled', 'group', 'tournament']

const toLocalInput = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const toIso = (value) => {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

function SectionHeader({ icon: Icon, title, desc }) {
  return (
    <div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-green-50 text-green-600">
        <Icon className="size-4" />
      </span>
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
        <p className="text-[11px] font-semibold text-slate-400">{desc}</p>
      </div>
    </div>
  )
}

export default function SettingsTab({ tournament, refresh }) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const navigate = useNavigate()
  const editable = tournament.settings_editable ?? ['draft', 'open_for_registration', 'registration_closed'].includes(tournament.status)
  const registrationOpen = tournament.status === 'open_for_registration'

  const [name, setName] = useState(tournament.name ?? '')
  const [format, setFormat] = useState(tournament.tournament_format ?? 'groups_knockout')
  const [leagueMode, setLeagueMode] = useState(tournament.league_mode ?? 'single_round_robin')
  const [restDaysMinimum, setRestDaysMinimum] = useState(tournament.rest_days_minimum ?? 1)
  const [teamsCount, setTeamsCount] = useState(tournament.teams_count ?? 8)
  const [teamsPerGroup, setTeamsPerGroup] = useState(tournament.teams_per_group ?? 4)
  const [maxPlayersPerTeam, setMaxPlayersPerTeam] = useState(tournament.max_players_per_team ?? '')
  const [qualifyPerGroup, setQualifyPerGroup] = useState(tournament.qualify_per_group ?? 2)
  const [groupMode, setGroupMode] = useState(tournament.group_mode ?? 'fixed')
  const [matchDuration, setMatchDuration] = useState(tournament.match_duration_minutes ?? 90)
  const [cardAccumulation, setCardAccumulation] = useState(tournament.card_accumulation ?? 'tournament')
  const [reservationMode, setReservationMode] = useState(tournament.terrain_reservation_mode ?? 'independent')
  const [foulEnabled, setFoulEnabled] = useState(Boolean(tournament.foul_rules_enabled))
  // Placement (third-place) match: on unless the stored value says otherwise.
  const storedThirdPlace = tournament.third_place_enabled !== false
  const [thirdPlaceEnabled, setThirdPlaceEnabled] = useState(storedThirdPlace)
  const [playerFoulThreshold, setPlayerFoulThreshold] = useState(tournament.player_foul_threshold ?? '')
  const [playerPenaltyMinutes, setPlayerPenaltyMinutes] = useState(tournament.player_penalty_minutes ?? '')
  const [playerFoulRepeat, setPlayerFoulRepeat] = useState(tournament.player_foul_repeat ?? true)
  const [teamFoulThreshold, setTeamFoulThreshold] = useState(tournament.team_foul_threshold ?? '')
  const [teamFoulRepeat, setTeamFoulRepeat] = useState(tournament.team_foul_repeat ?? true)
  const [foulResetScope, setFoulResetScope] = useState(tournament.foul_reset_scope ?? 'half')
  const [reservationModeBusy, setReservationModeBusy] = useState(false)
  const [matchesPerDay, setMatchesPerDay] = useState(tournament.matches_per_day ?? '')
  const [regStart, setRegStart] = useState(toLocalInput(tournament.registration_start_at))
  const [regEnd, setRegEnd] = useState(toLocalInput(tournament.registration_end_at))
  const [regFee, setRegFee] = useState(tournament.registration_fee ?? '')
  const [rules, setRules] = useState(tournament.rules ?? '')
  const [primaryColor, setPrimaryColor] = useState(tournament.primary_color ?? '')
  const [secondaryColor, setSecondaryColor] = useState(tournament.secondary_color ?? '')
  const [coverFile, setCoverFile] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toggleBusy, setToggleBusy] = useState(false)
  const [brandingBusy, setBrandingBusy] = useState(false)
  const [hiddenBusy, setHiddenBusy] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [regenBusy, setRegenBusy] = useState(false)
  const removeConfirm = useConfirm()
  const regenConfirm = useConfirm()

  const isGroupFormat = format === 'groups_knockout' || format === 'groups_only'
  const derivedGroups = isGroupFormat
    ? Math.max(2, Math.min(16, Math.ceil(Number(teamsCount || 0) / Math.max(2, Number(teamsPerGroup || 2)))))
    : 0
  const computedKnockout = derivedGroups * Number(qualifyPerGroup || 0)

  const save = async () => {
    setBusy(true)
    try {
      await api.put(`/committee/tournaments/${tournament.id}`, {
        name,
        tournament_format: format,
        rest_days_minimum: format === 'league' ? (restDaysMinimum === '' ? 1 : Number(restDaysMinimum)) : null,
        league_mode: format === 'league' ? leagueMode : null,
        teams_count: teamsCount === '' ? null : Number(teamsCount),
        teams_per_group: isGroupFormat ? Number(teamsPerGroup) : null,
        max_players_per_team: maxPlayersPerTeam === '' || maxPlayersPerTeam === null ? null : Number(maxPlayersPerTeam),
        qualify_per_group: isGroupFormat ? Number(qualifyPerGroup) : null,
        knockout_teams: format === 'groups_knockout'
          ? computedKnockout
          : format === 'knockout_only'
            ? Number(tournament.knockout_teams || tournament.teams_count)
            : null,
        group_mode: groupMode,
        match_duration_minutes: matchDuration,
        card_accumulation: cardAccumulation,
        matches_per_day: matchesPerDay === '' || matchesPerDay === null ? null : matchesPerDay,
        registration_start_at: toIso(regStart),
        registration_end_at: toIso(regEnd),
        registration_fee: regFee === '' ? 0 : regFee,
        rules: rules || null,
        foul_rules_enabled: foulEnabled,
        // Sent only when changed: a refused change must not block unrelated settings.
        ...(thirdPlaceEnabled !== storedThirdPlace ? { third_place_enabled: thirdPlaceEnabled } : {}),
        player_foul_threshold: playerFoulThreshold === '' || playerFoulThreshold === null ? null : Number(playerFoulThreshold),
        player_penalty_minutes: playerPenaltyMinutes === '' || playerPenaltyMinutes === null ? null : Number(playerPenaltyMinutes),
        player_foul_repeat: playerFoulRepeat,
        team_foul_threshold: teamFoulThreshold === '' || teamFoulThreshold === null ? null : Number(teamFoulThreshold),
        team_foul_repeat: teamFoulRepeat,
        foul_reset_scope: foulResetScope,
      })
      toast.success(t('committee.detail.settingsSaved'))
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  const toggleRegistration = async (open) => {
    setToggleBusy(true)
    try {
      const endpoint = open ? '/open-registration' : '/close-registration'
      await api.post(`/committee/tournaments/${tournament.id}${endpoint}`)
      toast.success(t(open ? 'committee.detail.openRegistrationToast' : 'committee.detail.closeRegistrationToast'))
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setToggleBusy(false)
    }
  }

  const saveBranding = async () => {
    setBrandingBusy(true)
    try {
      const fd = new FormData()
      if (logoFile) fd.append('logo', logoFile)
      if (coverFile) fd.append('cover', coverFile)
      if (primaryColor) fd.append('primary_color', primaryColor)
      if (secondaryColor) fd.append('secondary_color', secondaryColor)
      await api.post(`/committee/tournaments/${tournament.id}/branding`, fd)
      toast.success(t('committee.detail.brandingUpdated'))
      setLogoFile(null)
      setCoverFile(null)
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBrandingBusy(false)
    }
  }

  const toggleHidden = async () => {
    setHiddenBusy(true)
    try {
      const endpoint = tournament.is_hidden ? '/unhide' : '/hide'
      await api.post(`/committee/tournaments/${tournament.id}${endpoint}`)
      toast.success(t(tournament.is_hidden ? 'committee.detail.tournamentShown' : 'committee.detail.tournamentHidden'))
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setHiddenBusy(false)
    }
  }

  
  const handleRegenerateFixtures = async () => {
    setRegenBusy(true)
    try {
      const res = await api.post('/committee/tournaments/' + tournament.id + '/fixtures', {
        stage: 'league',
        regenerate: true,
      })
      toast.success(res.data?.message || 'تمت إعادة توليد جدول مواجهات الدوري بنجاح')
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setRegenBusy(false)
    }
  }

  const submitRemove = async () => {
    setDeleteBusy(true)
    try {
      await api.delete(`/committee/tournaments/${tournament.id}`)
      toast.success(t('committee.detail.tournamentDeleted'))
      navigate('/committee/tournaments')
    } catch (e) {
      toastApiError(e, t)
      return false
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {tournament.is_hidden && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] font-bold text-amber-700">
          <EyeOff className="size-4 shrink-0" />
          {t('committee.detail.tournamentHiddenNote')}
        </p>
      )}

      <Card title={t('committee.detail.settings')} subtitle={t('committee.detail.settingsDesc')}>
        {!editable && (
          <p className="mb-5 flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] font-bold text-amber-700">
            <Lock className="size-4 shrink-0" />
            {t('committee.detail.settingsLocked')}
          </p>
        )}

        <Field label={t('committee.detail.settingsName')}>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} disabled={!editable} />
        </Field>
      </Card>

      <Card>
        <SectionHeader
          icon={Palette}
          title={t('committee.detail.settingsSectionBranding')}
          desc={t('committee.detail.settingsSectionBrandingDesc')}
        />
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold text-slate-600">{t('committee.detail.settingsBrandingLogo')}</p>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-3 transition-colors hover:border-green-400">
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
                  {(logoFile || tournament.logo_url) ? (
                    <img src={logoFile ? URL.createObjectURL(logoFile) : tournament.logo_url} alt="" className="size-full object-cover" />
                  ) : (
                    <ImagePlus className="size-5 text-slate-400" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-700">
                    {logoFile ? logoFile.name : t('committee.detail.settingsBrandingUpload')}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">{t('committee.detail.settingsBrandingLogoHint')}</span>
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
              </label>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold text-slate-600">{t('committee.detail.settingsBrandingCover')}</p>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-3 transition-colors hover:border-green-400">
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
                  {(coverFile || tournament.cover_url) ? (
                    <img src={coverFile ? URL.createObjectURL(coverFile) : tournament.cover_url} alt="" className="size-full object-cover" />
                  ) : (
                    <ImagePlus className="size-5 text-slate-400" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-700">
                    {coverFile ? coverFile.name : t('committee.detail.settingsBrandingUpload')}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">{t('committee.detail.settingsBrandingCoverHint')}</span>
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
              </label>
            </div>
          </div>
          <FieldRow>
            <Field label={t('committee.detail.settingsBrandingPrimary')}>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primaryColor || '#16a34a'}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="size-11 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                />
                <input
                  className={inputClass}
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  placeholder="#16a34a"
                />
              </div>
            </Field>
            <Field label={t('committee.detail.settingsBrandingSecondary')}>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={secondaryColor || '#0f172a'}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="size-11 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                />
                <input
                  className={inputClass}
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  placeholder="#0f172a"
                />
              </div>
            </Field>
          </FieldRow>
          <div className="flex justify-end">
            <Button variant="outline" loading={brandingBusy} onClick={saveBranding}>
              <Save className="size-4" />
              {t('committee.detail.settingsBrandingSave')}
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={CalendarClock}
          title={t('committee.detail.settingsSectionRegistration')}
          desc={t('committee.detail.settingsSectionRegistrationDesc')}
        />
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-800">{t('committee.detail.settingsRegistrationEnabled')}</p>
              <p className="text-[11px] font-semibold text-slate-400">{t('committee.detail.settingsRegistrationEnabledHint')}</p>
              {!registrationOpen && editable && tournament.status !== 'draft' && (
                <p className="mt-1 text-[11px] font-bold text-amber-600">{t('committee.detail.settingsRegistrationClosedNote')}</p>
              )}
            </div>
            <Toggle
              checked={registrationOpen}
              disabled={!editable || toggleBusy}
              onChange={toggleRegistration}
              title={t('committee.detail.settingsRegistrationEnabled')}
            />
          </div>
          <FieldRow>
            <Field label={t('committee.detail.settingsRegistrationStart')}>
              <input
                type="datetime-local"
                className={inputClass}
                value={regStart}
                onChange={(e) => setRegStart(e.target.value)}
                disabled={!editable}
              />
            </Field>
            <Field label={t('committee.detail.settingsRegistrationEnd')}>
              <input
                type="datetime-local"
                className={inputClass}
                value={regEnd}
                onChange={(e) => setRegEnd(e.target.value)}
                disabled={!editable}
              />
            </Field>
          </FieldRow>
          <Field label={t('committee.detail.registrationFee')}>
            <input
              type="number"
              min="0"
              step="0.01"
              className={inputClass}
              value={regFee}
              onChange={(e) => setRegFee(e.target.value)}
              placeholder="0"
              disabled={!editable}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={ScrollText}
          title={t('committee.detail.settingsSectionRules')}
          desc={t('committee.detail.settingsSectionRulesDesc')}
        />
        <Field label={t('committee.detail.settingsRules')} hint={t('committee.detail.settingsRulesHint')}>
          <textarea
            className={`${inputClass} min-h-32 resize-y py-3`}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            placeholder={t('committee.detail.settingsRulesPlaceholder')}
            disabled={!editable}
          />
        </Field>
      </Card>

      <Card>
        <SectionHeader
          icon={SlidersHorizontal}
          title={t('committee.detail.settingsSectionFormat')}
          desc={t('committee.detail.settingsSectionFormatDesc')}
        />
        <div className="space-y-4">
          <Field label={t('committee.detail.settingsFormatLabel')}>
            <select className={selectClass} value={format} onChange={(e) => setFormat(e.target.value)} disabled={!editable}>
              {formats.map((f) => (
                <option key={f} value={f}>{t(`committee.tournaments.formats.${f}`)}</option>
              ))}
            </select>
          </Field>
          {format === 'league' && (
            <div className="space-y-4 rounded-2xl border border-green-200 bg-green-50/50 p-4">
              <Field label="نظام مواجهات الدوري" hint="حدد طريقة التباري بين فرق الدوري">
                <select
                  className={selectClass}
                  value={leagueMode}
                  onChange={(e) => setLeagueMode(e.target.value)}
                  disabled={!editable}
                >
                  <option value="single_round_robin">دوري ذهاب فقط (Single Round Robin)</option>
                  <option value="double_round_robin">دوري ذهاب وإياب (Double Round Robin)</option>
                </select>
              </Field>

              <Field
                label="الحد الأدنى لأيام الراحة الإلزامية بين المباريات"
                hint="الفاصل الإلزامي بين كل مباراتين يخوضهما الفريق (الافتراضي: 1 يوم كامل - مثلاً الثلاثاء ثم الخميس)"
              >
                <input
                  type="number"
                  min="0"
                  max="14"
                  className={inputClass}
                  value={restDaysMinimum}
                  onChange={(e) => setRestDaysMinimum(e.target.value)}
                  disabled={!editable}
                />
              </Field>
            </div>
          )}
          {isGroupFormat && (
            <div className="grid gap-3 sm:grid-cols-2">
              {modes.map(({ key, icon: Icon, label, desc }) => {
                const selected = groupMode === key
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!editable}
                    onClick={() => setGroupMode(key)}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-colors ${
                      selected ? 'border-green-400 bg-green-50/70 ring-1 ring-green-400' : 'border-slate-200 bg-white hover:border-slate-300'
                    } ${!editable ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                        selected ? 'bg-lime text-lime-ink' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
                        {t(label)}
                        {selected && <Check className="size-4 text-green-500" />}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">{t(desc)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
          <FieldRow>
            <Field label={t('committee.detail.settingsMatchDuration')}>
              <input
                type="number"
                min="1"
                max="300"
                className={inputClass}
                value={matchDuration}
                onChange={(e) => setMatchDuration(e.target.value)}
                disabled={!editable}
              />
            </Field>
            <Field label={t('committee.detail.settingsMatchesPerDay')} hint={t('committee.detail.settingsMatchesPerDayHint')}>
              <input
                type="number"
                min="1"
                max="30"
                className={inputClass}
                value={matchesPerDay}
                onChange={(e) => setMatchesPerDay(e.target.value)}
                placeholder={t('committee.detail.settingsMatchesPerDayPlaceholder')}
                disabled={!editable}
              />
            </Field>
          </FieldRow>
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={ShieldAlert}
          title={t('committee.detail.settingsSectionCards')}
          desc={t('committee.detail.settingsSectionCardsDesc')}
        />
        <div className="space-y-4">
          <Field label={t('committee.detail.settingsCardAccumulation')} hint={t('committee.detail.settingsCardAccumulationHint')}>
            <select
              className={selectClass}
              value={cardAccumulation}
              onChange={(e) => setCardAccumulation(e.target.value)}
              disabled={!editable}
            >
              {cardAccumulationModes.map((m) => (
                <option key={m} value={m}>{t(`committee.detail.cardAccumulation.${m}`)}</option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={MapPin}
          title={t('committee.detail.settingsSectionReservation')}
          desc={t('committee.detail.settingsSectionReservationDesc')}
        />
        <div className="space-y-4">
          <Field
            label={t('committee.detail.settingsReservationMode')}
            hint={t('committee.detail.settingsReservationModeHint')}
          >
            <div className="flex gap-2">
              {(['independent', 'integrated']).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={async () => {
                    if (m === reservationMode) return
                    setReservationModeBusy(true)
                    try {
                      await api.post(`/committee/tournaments/${tournament.id}/reservation-mode`, {
                        terrain_reservation_mode: m,
                      })
                      setReservationMode(m)
                      toast.success(t(`committee.detail.reservationMode.${m}.saved`))
                      refresh()
                    } catch (e) {
                      toastApiError(e, t)
                    } finally {
                      setReservationModeBusy(false)
                    }
                  }}
                  disabled={reservationModeBusy}
                  className={`flex-1 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition ${
                    reservationMode === m
                      ? 'border-[var(--c-primary)] bg-[var(--c-primary)]/10 text-[var(--c-primary)]'
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  {t(`committee.detail.reservationMode.${m}.label`)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              {reservationMode === 'integrated'
                ? t('committee.detail.reservationMode.integrated.desc')
                : t('committee.detail.reservationMode.independent.desc')}
            </p>
          </Field>
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={Trophy}
          title="مباراة الترتيب (المركز الثالث والرابع)"
          desc="تُضاف مباراة بين خاسري نصف النهائي بعد الأدوار الإقصائية. عند الإيقاف لا تُنشأ هذه المباراة."
        />
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-slate-800">تفعيل مباراة الترتيب</p>
            <p className="text-[11px] font-semibold text-slate-400">تظهر ضمن الأدوار الإقصائية في البرنامج والشجرة</p>
          </div>
          <Toggle checked={thirdPlaceEnabled} disabled={!editable} onChange={setThirdPlaceEnabled} title="تفعيل مباراة الترتيب" />
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={AlertTriangle}
          title={t('committee.detail.settingsSectionFoul')}
          desc={t('committee.detail.settingsSectionFoulDesc')}
        />
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-800">{t('committee.detail.settingsFoulEnabled')}</p>
              <p className="text-[11px] font-semibold text-slate-400">{t('committee.detail.settingsFoulEnabledHint')}</p>
            </div>
            <Toggle checked={foulEnabled} disabled={!editable} onChange={setFoulEnabled} title={t('committee.detail.settingsFoulEnabled')} />
          </div>

          {foulEnabled && (
            <>
              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="mb-3 text-xs font-extrabold text-slate-700">{t('committee.detail.settingsFoulPlayerSection')}</p>
                <FieldRow>
                  <Field label={t('committee.detail.settingsFoulPThreshold')}>
                    <input
                      type="number"
                      min="2"
                      max="99"
                      className={inputClass}
                      value={playerFoulThreshold}
                      onChange={(e) => setPlayerFoulThreshold(e.target.value)}
                      placeholder="5"
                      disabled={!editable}
                    />
                  </Field>
                  <Field label={t('committee.detail.settingsFoulPMinutes')}>
                    <input
                      type="number"
                      min="1"
                      max="180"
                      className={inputClass}
                      value={playerPenaltyMinutes}
                      onChange={(e) => setPlayerPenaltyMinutes(e.target.value)}
                      placeholder="5"
                      disabled={!editable}
                    />
                  </Field>
                </FieldRow>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-[11px] font-bold text-slate-600">{t('committee.detail.settingsFoulRepeat')}</p>
                  <Toggle checked={playerFoulRepeat} disabled={!editable} onChange={setPlayerFoulRepeat} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="mb-3 text-xs font-extrabold text-slate-700">{t('committee.detail.settingsFoulTeamSection')}</p>
                <Field label={t('committee.detail.settingsFoulTThreshold')}>
                  <input
                    type="number"
                    min="2"
                    max="99"
                    className={inputClass}
                    value={teamFoulThreshold}
                    onChange={(e) => setTeamFoulThreshold(e.target.value)}
                    placeholder="10"
                    disabled={!editable}
                  />
                </Field>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-[11px] font-bold text-slate-600">{t('committee.detail.settingsFoulRepeat')}</p>
                  <Toggle checked={teamFoulRepeat} disabled={!editable} onChange={setTeamFoulRepeat} />
                </div>
              </div>

              <Field label={t('committee.detail.settingsFoulResetScope')} hint={t('committee.detail.settingsFoulResetScopeHint')}>
                <select className={selectClass} value={foulResetScope} onChange={(e) => setFoulResetScope(e.target.value)} disabled={!editable}>
                  <option value="match">{t('committee.detail.settingsFoulResetScope.match')}</option>
                  <option value="half">{t('committee.detail.settingsFoulResetScope.half')}</option>
                </select>
              </Field>
            </>
          )}
        </div>
      </Card>

      <Card>
        <SectionHeader
          icon={Users}
          title={t('committee.detail.settingsSectionTeamLimits')}
          desc={t('committee.detail.settingsSectionTeamLimitsDesc')}
        />
        <div className="space-y-4">
          <FieldRow>
            <Field label={t('committee.detail.settingsTeamsCount')}>
              <input
                type="number"
                min="2"
                max="64"
                className={inputClass}
                value={teamsCount}
                onChange={(e) => setTeamsCount(e.target.value)}
                disabled={!editable}
              />
            </Field>
            {isGroupFormat && (
              <Field label={t('committee.detail.settingsTeamsPerGroup')}>
                <input
                  type="number"
                  min="2"
                  max="16"
                  className={inputClass}
                  value={teamsPerGroup}
                  onChange={(e) => setTeamsPerGroup(e.target.value)}
                  disabled={!editable}
                />
              </Field>
            )}
          </FieldRow>
          <Field label={t('committee.detail.settingsMaxPlayersPerTeam')} hint={t('committee.detail.settingsMaxPlayersPerTeamHint')}>
            <input
              type="number"
              min="1"
              max="99"
              className={inputClass}
              value={maxPlayersPerTeam}
              onChange={(e) => setMaxPlayersPerTeam(e.target.value)}
              placeholder={t('committee.detail.settingsMaxPlayersPerTeamPlaceholder')}
              disabled={!editable}
            />
          </Field>
          {isGroupFormat && (
            <Field label={t('committee.detail.settingsGroupsCount')} hint={t('committee.detail.settingsGroupsDerived')}>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700">
                <Users className="size-4 text-slate-400" />
                {groupMode === 'free'
                  ? t('committee.detail.settingsGroupsDynamic')
                  : t('committee.tournaments.form.derivedGroups', { count: derivedGroups })}
              </div>
            </Field>
          )}
          {isGroupFormat && (
            <FieldRow>
              <Field label={t('committee.detail.settingsQualifyPerGroup')}>
                <input
                  type="number"
                  min="1"
                  max="16"
                  className={inputClass}
                  value={qualifyPerGroup}
                  onChange={(e) => setQualifyPerGroup(e.target.value)}
                  disabled={!editable}
                />
              </Field>
              <Field label={t('committee.detail.settingsKnockoutTeams')} hint={t('committee.detail.settingsKnockoutDerived')}>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700">
                  <Trophy className="size-4 text-slate-400" />
                  {format === 'groups_knockout'
                    ? computedKnockout
                    : format === 'knockout_only'
                      ? (tournament.knockout_teams || tournament.teams_count)
                      : '—'}
                </div>
              </Field>
            </FieldRow>
          )}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button loading={busy} onClick={save} disabled={!editable}>
          <Save className="size-4" />
          {t('committee.detail.settingsSave')}
        </Button>
      </div>

      <Card>
        <SectionHeader
          icon={Trash2}
          title={t('committee.detail.settingsSectionDanger')}
          desc={t('committee.detail.settingsSectionDangerDesc')}
        />
        <div className="space-y-3">
          {tournament.tournament_format === 'league' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-amber-800">إعادة توليد جدول الدوري</p>
                <p className="text-[11px] font-semibold text-amber-600">
                  إعادة إنشاء جميع مواجهات الدوري من جديد. سيتم مسح أي مواعيد محددة للمباريات غير الملعوبة. لن يتم التنفيذ إذا كانت هناك نتائج مسجلة.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-amber-300 text-amber-800 hover:bg-amber-100"
                loading={regenBusy}
                onClick={() =>
                  regenConfirm.run(handleRegenerateFixtures, {
                    title: 'تأكيد إعادة توليد جدول مواجهات الدوري',
                    description:
                      'هل أنت متأكد من رغبتك في إعادة توليد جدول الدوري؟ سيؤدي ذلك إلى حذف كافة المواعيد غير الملعوبة وإعادة ترتيب المواجهات عشوائياً. يرجى العلم أنه إذا كانت هناك أي مباراة ملعوبة ومسجلة نتيجتها، فلن يسمح النظام بالإجراء حفاظاً على سلامة النتائج.',
                    confirmLabel: 'إعادة التوليد الآن',
                    tone: 'danger',
                  })
                }
              >
                <RotateCcw className="size-3.5" />
                إعادة التوليد
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-800">{t('committee.detail.settingsHideTitle')}</p>
              <p className="text-[11px] font-semibold text-slate-400">{t('committee.detail.settingsHideDesc')}</p>
            </div>
            <Button variant={tournament.is_hidden ? 'soft' : 'outline'} size="sm" loading={hiddenBusy} onClick={toggleHidden}>
              {tournament.is_hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              {t(tournament.is_hidden ? 'committee.detail.settingsShow' : 'committee.detail.settingsHide')}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50/60 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-rose-700">{t('committee.detail.settingsRemoveTitle')}</p>
              <p className="text-[11px] font-semibold text-rose-400">{t('committee.detail.settingsRemoveDesc')}</p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() =>
                removeConfirm.run(submitRemove, {
                  title: t('committee.detail.settingsRemoveConfirmTitle', { name: tournament.name }),
                  description: t('committee.detail.settingsRemoveConfirmDesc'),
                  confirmLabel: t('committee.detail.settingsRemoveConfirm'),
                  tone: 'danger',
                })
              }
            >
              <Trash2 className="size-3.5" />
              {t('committee.detail.settingsRemove')}
            </Button>
          </div>
        </div>
      </Card>

            <ConfirmDialog
        open={regenConfirm.open}
        loading={regenConfirm.loading || regenBusy}
        onConfirm={regenConfirm.confirm}
        onClose={regenConfirm.close}
        {...regenConfirm.options}
      />
      <ConfirmDialog
        open={removeConfirm.open}
        loading={removeConfirm.loading || deleteBusy}
        onConfirm={removeConfirm.confirm}
        onClose={removeConfirm.close}
        {...removeConfirm.options}
      />
    </div>
  )
}