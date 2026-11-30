// All verified stats of the player, shown as one scoreboard. Values come from the profile API.
const TILES = (stats) => [
  { id: 'goals', label: 'الأهداف', value: stats.goals ?? 0, hint: 'أهداف معتمدة في المباريات', accent: true },
  { id: 'assists', label: 'التمريرات الحاسمة', value: stats.assists ?? 0, hint: 'صناعة أهداف معتمدة' },
  { id: 'matches', label: 'المباريات الملعوبة', value: stats.matches_played ?? 0, hint: 'ظهور معتمد في التشكيلة' },
  { id: 'tournaments', label: 'البطولات', value: stats.tournaments_count ?? 0, hint: 'مشاركات رسمية' },
  { id: 'won', label: 'البطولات المتوجة', value: stats.tournaments_won ?? 0, hint: 'فاز فريقه بنهائي البطولة' },
  { id: 'power', label: 'القوة التهديفية', value: Number(stats.goals_per_match ?? 0).toFixed(2), hint: 'أهداف لكل مباراة ملعوبة' },
  { id: 'yellow', label: 'بطاقات صفراء', value: stats.yellow_cards ?? 0, hint: 'من تقارير الحكام' },
  { id: 'red', label: 'بطاقات حمراء', value: stats.red_cards ?? 0, hint: 'من تقارير الحكام' },
]

export default function PlayerStatsGrid({ stats }) {
  if (!stats) return null

  return (
    <section aria-labelledby="player-stats-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="player-stats-title" className="text-lg font-black text-ink dark:text-on-ink sm:text-xl">
          الإحصائيات المعتمدة
        </h2>
        <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">مستخرجة من تقارير المباريات</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {TILES(stats).map((t) => (
          <article
            key={t.id}
            className={`rounded-2xl border p-5 ${
              t.accent
                ? 'border-transparent bg-lime text-lime-ink'
                : 'border-line bg-white text-ink dark:border-[#303832] dark:bg-[#1B201D] dark:text-on-ink'
            }`}
          >
            <p className={`text-sm font-bold ${t.accent ? 'text-lime-ink/80' : 'text-muted dark:text-[#B2B9B3]'}`}>{t.label}</p>
            <p className="mt-2 text-4xl font-black tabular-nums leading-none sm:text-5xl">{t.value}</p>
            <p className={`mt-3 text-xs font-semibold ${t.accent ? 'text-lime-ink/75' : 'text-muted dark:text-[#B2B9B3]'}`}>{t.hint}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
