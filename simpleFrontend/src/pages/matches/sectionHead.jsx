// Shared header for every matches section: a numbered rule, a large title, a short line and an optional action.
export default function SectionHead({ index, title, subtitle, action = null, tone = 'light' }) {
  const dark = tone === 'dark'

  return (
    <header className={`grid items-end gap-6 border-t-[3px] pt-6 lg:grid-cols-12 ${dark ? 'border-lime' : 'border-ink dark:border-lime'}`}>
      <div className="lg:col-span-8">
        <span className={`text-sm font-black tabular-nums ${dark ? 'text-lime' : 'text-muted'}`}>{index}</span>
        <h2 className={`mt-2 text-2xl font-black leading-tight sm:text-4xl lg:text-3xl ${dark ? 'text-white' : 'text-ink dark:text-on-ink'}`}>
          {title}
        </h2>
        {subtitle && (
          <p className={`mt-3 max-w-xl text-sm leading-relaxed lg:text-base ${dark ? 'text-white/70' : 'text-muted'}`}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="lg:col-span-4 lg:justify-self-end">{action}</div>}
    </header>
  )
}
