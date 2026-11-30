import { formatPositionArabic, formatFootArabic } from './header'

// Three looks for the same 9:16 player card. Each fills the frame it is given and shows
// the same facts: identity, body details, the eight verified stats and the player's link.

export const CARD_VARIANTS = [
  { id: 'pitch', label: 'الملعب' },
  { id: 'paper', label: 'الورقة' },
  { id: 'ticket', label: 'التذكرة' },
]

export function cardData(player, stats) {
  const facts = [
    player.preferred_foot && { label: 'القدم', value: formatFootArabic(player.preferred_foot) },
    player.height_cm && { label: 'الطول', value: `${player.height_cm} سم` },
    player.weight_kg && { label: 'الوزن', value: `${player.weight_kg} كغ` },
    player.age && { label: 'العمر', value: `${player.age} سنة` },
  ].filter(Boolean)

  const figures = [
    { label: 'الأهداف', value: stats?.goals ?? 0, lead: true },
    { label: 'التمريرات', value: stats?.assists ?? 0 },
    { label: 'المباريات', value: stats?.matches_played ?? 0 },
    { label: 'البطولات', value: stats?.tournaments_count ?? 0 },
    { label: 'متوّجة', value: stats?.tournaments_won ?? 0 },
    { label: 'تهديف/مباراة', value: Number(stats?.goals_per_match ?? 0).toFixed(2) },
    { label: 'صفراء', value: stats?.yellow_cards ?? 0 },
    { label: 'حمراء', value: stats?.red_cards ?? 0 },
  ]

  return {
    facts,
    figures,
    position: formatPositionArabic(player.position),
    initials: (player.name || 'ل').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(''),
  }
}

function Portrait({ player, hasPhoto, onError, className }) {
  return (
    <div className={className}>
      {hasPhoto ? (
        <img src={player.avatar_url} alt={player.name} onError={onError} className="size-full object-cover object-top" />
      ) : (
        <div className="grid size-full place-items-center text-3xl font-black">
          {(player.name || 'ل').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('')}
        </div>
      )}
    </div>
  )
}

// 1. The pitch: dark poster, lime frame, stat tiles.
export function PitchCard({ player, stats, host, path, hasPhoto, onImgError }) {
  const d = cardData(player, stats)
  return (
    <div className="flex size-full flex-col justify-between bg-[#0B1220] p-4 text-white">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-lime text-[11px] font-black text-lime-ink">AN</span>
          <span className="text-xs font-black">أجي نقصرو</span>
        </span>
        <span className="rounded-full bg-lime px-2.5 py-1 text-[9px] font-black text-lime-ink">لاعب موثّق</span>
      </div>

      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <Portrait
            player={player}
            hasPhoto={hasPhoto}
            onError={onImgError}
            className="aspect-[4/5] w-24 overflow-hidden rounded-2xl bg-slate-900 ring-4 ring-lime"
          />
          {player.number != null && (
            <span className="absolute -bottom-2 -end-2 grid size-8 place-items-center rounded-xl bg-lime text-sm font-black text-lime-ink">
              {player.number}
            </span>
          )}
        </div>
        <h4 className="mt-2 break-words text-xl font-black leading-tight">{player.name}</h4>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
          <span className="rounded-full bg-lime/20 px-2 py-0.5 text-[10px] font-black text-lime">{d.position}</span>
          {player.team && (
            <span className="max-w-[10rem] truncate rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {player.team.name}
            </span>
          )}
        </div>
        {d.facts.length > 0 && (
          <div className="mt-2 flex justify-center gap-3 text-center">
            {d.facts.map((f) => (
              <div key={f.label}>
                <p className="text-[8px] font-bold text-slate-400">{f.label}</p>
                <p className="text-[11px] font-black">{f.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1">
        {d.figures.map((s) => (
          <div key={s.label} className={`rounded-lg p-1.5 text-center ${s.lead ? 'bg-lime text-lime-ink' : 'border border-slate-800 bg-slate-900/80'}`}>
            <p className={`text-[8px] font-bold ${s.lead ? 'text-lime-ink/80' : 'text-slate-400'}`}>{s.label}</p>
            <p className="text-base font-black leading-none tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
        <span className="text-[8px] font-bold text-slate-400">منصة كرة القدم في المغرب</span>
        <span dir="ltr" className="max-w-[62%] truncate text-[8px] font-extrabold text-lime">{host}{path}</span>
      </div>
    </div>
  )
}

// 2. The paper: light editorial card, ruled figures, the goals set large.
export function PaperCard({ player, stats, host, path, hasPhoto, onImgError }) {
  const d = cardData(player, stats)
  return (
    <div className="flex size-full flex-col justify-between bg-white p-5 text-ink">
      <div className="flex items-center justify-between border-b border-ink pb-2">
        <span className="text-xs font-black">أجي نقصرو</span>
        <span className="rounded-full border border-ink px-2 py-0.5 text-[9px] font-black">موثّق</span>
      </div>

      <div className="flex items-end gap-4">
        <Portrait
          player={player}
          hasPhoto={hasPhoto}
          onError={onImgError}
          className="aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-paper"
        />
        <div className="min-w-0">
          <h4 className="break-words text-2xl font-black leading-tight">{player.name}</h4>
          <p className="mt-1 text-xs font-bold text-muted">
            {d.position}
            {player.number != null ? ` · رقم ${player.number}` : ''}
          </p>
          {player.team && <p className="mt-0.5 truncate text-xs font-bold text-ink">{player.team.name}</p>}
        </div>
      </div>

      <div className="rounded-2xl bg-lime px-4 py-3">
        <p className="text-xs font-bold text-lime-ink">الأهداف</p>
        <p className="text-5xl font-black leading-none tabular-nums text-lime-ink">{stats?.goals ?? 0}</p>
      </div>

      <dl className="divide-y divide-line text-sm">
        {d.figures.slice(1).map((s) => (
          <div key={s.label} className="flex items-center justify-between py-1.5">
            <dt className="font-bold text-muted">{s.label}</dt>
            <dd className="text-lg font-black tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      {d.facts.length > 0 && (
        <p className="text-[10px] font-bold text-muted">{d.facts.map((f) => `${f.label}: ${f.value}`).join('  ·  ')}</p>
      )}

      <p dir="ltr" className="truncate border-t border-line pt-2 text-[9px] font-extrabold">{host}{path}</p>
    </div>
  )
}

// 3. The ticket: a solid lime card with a perforated stub and a stat table.
export function TicketCard({ player, stats, host, path, hasPhoto, onImgError }) {
  const d = cardData(player, stats)
  return (
    <div className="flex size-full flex-col bg-lime p-5 text-lime-ink">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black">أجي نقصرو</span>
        <span className="rounded-md bg-ink px-2 py-0.5 text-[9px] font-black text-on-ink">لاعب موثّق</span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Portrait
          player={player}
          hasPhoto={hasPhoto}
          onError={onImgError}
          className="size-20 shrink-0 overflow-hidden rounded-2xl bg-ink"
        />
        <div className="min-w-0">
          <h4 className="break-words text-2xl font-black leading-tight">{player.name}</h4>
          <p className="mt-1 text-xs font-bold">{d.position}{player.number != null ? ` · #${player.number}` : ''}</p>
          {player.team && <p className="truncate text-xs font-bold">{player.team.name}</p>}
        </div>
      </div>

      {/* Perforated edge */}
      <div className="my-4 border-t-2 border-dashed border-lime-ink/50" />

      <div className="grid grid-cols-2 gap-2">
        {d.figures.map((s) => (
          <div key={s.label} className="flex items-center justify-between rounded-xl bg-white/45 px-3 py-2">
            <span className="text-[11px] font-bold">{s.label}</span>
            <span className="text-xl font-black tabular-nums">{s.value}</span>
          </div>
        ))}
      </div>

      {d.facts.length > 0 && (
        <div className="mt-3 flex justify-between text-center text-[10px] font-bold">
          {d.facts.map((f) => (
            <span key={f.label}>
              {f.label} <span className="font-black">{f.value}</span>
            </span>
          ))}
        </div>
      )}

      <p dir="ltr" className="mt-auto truncate pt-3 text-[9px] font-extrabold">{host}{path}</p>
    </div>
  )
}
