import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Share2, ShieldCheck } from 'lucide-react'
import TeamLogo from '../../../components/profile/TeamLogo'

export const formatPositionArabic = (pos) => {
  if (!pos) return 'لاعب ميدان'
  const p = pos.toLowerCase()
  if (p === 'goalkeeper' || p === 'gk') return 'حارس مرمى'
  if (p === 'defender' || p === 'cb' || p === 'lb' || p === 'rb') return 'مدافع'
  if (p === 'midfielder' || p === 'cm' || p === 'cdm' || p === 'cam') return 'لاعب وسط'
  if (p === 'forward' || p === 'striker' || p === 'st' || p === 'lw' || p === 'rw') return 'مهاجم'
  return pos
}

export const formatRoleArabic = (role) => {
  if (!role) return null
  const r = role.toLowerCase()
  if (r === 'starter') return 'لاعب أساسي'
  if (r === 'substitute') return 'لاعب بديل'
  if (r === 'reserve') return 'احتياطي'
  return role
}

export const formatFootArabic = (foot) => {
  if (!foot) return null
  const f = foot.toLowerCase()
  if (f === 'right') return 'اليمنى'
  if (f === 'left') return 'اليسرى'
  if (f === 'both') return 'كلتا القدمين'
  return foot
}

export const formatStatusArabic = (status) => {
  if (!status) return null
  const s = status.toLowerCase()
  if (s === 'active') return { label: 'نشط وجاهز', tone: 'ok' }
  if (s === 'suspended') return { label: 'موقوف إدارياً', tone: 'bad' }
  if (s === 'injured') return { label: 'إصابة رياضية', tone: 'warn' }
  if (s === 'unavailable') return { label: 'غير متاح', tone: 'muted' }
  return null
}

const STATUS_TONE = {
  ok: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  bad: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200',
  warn: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  muted: 'bg-paper text-muted dark:bg-[#252B27] dark:text-[#B2B9B3]',
}

function Detail({ label, value }) {
  return (
    <div className="rounded-2xl border border-line bg-paper px-4 py-3 dark:border-[#303832] dark:bg-[#252B27]">
      <dt className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">{label}</dt>
      <dd className="mt-0.5 break-words text-base font-black text-ink dark:text-on-ink">{value}</dd>
    </div>
  )
}

export default function PlayerHeader({ player, onShareClick, onUpdateClick }) {
  const [imgError, setImgError] = useState(false)

  if (!player) return null

  const initials = player.name
    ? player.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('')
    : 'ل'
  const hasPhoto = Boolean(player.avatar_url) && !imgError
  const status = formatStatusArabic(player.status)

  const details = [
    player.preferred_foot && { label: 'القدم المفضلة', value: formatFootArabic(player.preferred_foot) },
    player.height_cm && { label: 'الطول', value: `${player.height_cm} سم` },
    player.weight_kg && { label: 'الوزن', value: `${player.weight_kg} كغ` },
    player.age && { label: 'العمر', value: `${player.age} سنة` },
  ].filter(Boolean)

  return (
    <section
      aria-labelledby="player-name"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 rounded-3xl border border-line bg-white p-5 shadow-sm dark:border-[#303832] dark:bg-[#1B201D] sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center"
    >
      {/* Portrait: the player's photo, or initials, with the shirt number */}
      <div className="relative mx-auto w-44 shrink-0 sm:w-52 md:w-56">
        <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-paper ring-4 ring-lime dark:bg-[#252B27]">
          {hasPhoto ? (
            <img
              src={player.avatar_url}
              alt={player.name}
              onError={() => setImgError(true)}
              className="size-full object-cover object-top"
            />
          ) : (
            <div className="grid size-full place-items-center text-5xl font-black text-ink dark:text-on-ink">
              {initials}
            </div>
          )}
        </div>
        {player.number != null && (
          <span
            className="absolute -bottom-3 -end-3 grid size-14 place-items-center rounded-2xl bg-ink text-xl font-black text-on-ink shadow-lg dark:bg-lime dark:text-lime-ink"
            title={`رقم القميص ${player.number}`}
          >
            {player.number}
          </span>
        )}
      </div>

      <div className="min-w-0 text-center md:text-start">
        <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
          <span className="rounded-full bg-lime px-3 py-1 text-xs font-black text-lime-ink">
            {formatPositionArabic(player.position)}
          </span>
          {formatRoleArabic(player.role) && (
            <span className="rounded-full border border-line px-3 py-1 text-xs font-bold text-muted dark:border-[#303832] dark:text-[#B2B9B3]">
              {formatRoleArabic(player.role)}
            </span>
          )}
          {status && (
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE[status.tone]}`}>{status.label}</span>
          )}
        </div>

        <h1
          id="player-name"
          className="mt-4 break-words text-3xl font-black leading-tight text-ink dark:text-on-ink sm:text-4xl"
        >
          {player.name}
        </h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#16834A] dark:text-[#D0FF38]">
          <ShieldCheck className="size-4" aria-hidden="true" />
          لاعب موثّق على المنصة
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 md:justify-start">
          {player.team ? (
            player.team.id != null ? (
              <Link
                to={`/teams/${player.team.id}`}
                className="inline-flex min-h-11 items-center gap-2.5 rounded-2xl border border-line px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]"
              >
                <TeamLogo team={player.team} className="size-7 rounded-lg" />
                <span>{player.team.name}</span>
                {player.team.city && <span className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">{player.team.city}</span>}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2.5 rounded-2xl border border-line px-4 py-2 text-sm font-bold text-ink dark:border-[#303832] dark:text-on-ink">
                <TeamLogo team={player.team} className="size-7 rounded-lg" />
                {player.team.name}
              </span>
            )
          ) : (
            <span className="rounded-2xl bg-paper px-4 py-2 text-sm font-bold text-muted dark:bg-[#252B27] dark:text-[#B2B9B3]">
              لاعب حر، بدون فريق حالي
            </span>
          )}
          <button
            type="button"
            onClick={onShareClick}
            aria-label="مشاركة بطاقة اللاعب"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-lime px-5 text-sm font-black text-lime-ink transition-[transform,filter] duration-200 hover:brightness-105 active:scale-[0.98]"
          >
            <Share2 className="size-4" aria-hidden="true" />
            <span>مشاركة بطاقة اللاعب</span>
          </button>
          {onUpdateClick && (
            <button
              type="button"
              onClick={onUpdateClick}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-line px-5 text-sm font-bold text-ink transition-colors hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]"
            >
              <span>تحديث بياناتي</span>
            </button>
          )}
        </div>

        {details.length > 0 && (
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {details.map((d) => (
              <Detail key={d.label} label={d.label} value={d.value} />
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}
