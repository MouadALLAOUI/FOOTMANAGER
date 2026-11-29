import { Children, isValidElement, useState } from 'react'

// Lays out a set of cards as a two-column grid on large screens.
// On phones the cards become tabs (labelled by each card's title) so only one chart is shown at a time.
export default function TabbedGrid({ children, className = '' }) {
  const items = Children.toArray(children).filter(isValidElement)
  const [activeIdx, setActiveIdx] = useState(0)
  const idx = Math.min(activeIdx, Math.max(items.length - 1, 0))

  return (
    <div className={className}>
      {items.length > 1 && (
        <div role="tablist" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
          {items.map((c, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === idx}
              onClick={() => setActiveIdx(i)}
              className={`min-h-11 max-w-[70vw] shrink-0 truncate rounded-2xl px-4 text-sm font-bold transition-colors ${
                i === idx ? 'bg-lime text-lime-ink' : 'bg-white text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              {c.props.title ?? String(i + 1)}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {items.map((c, i) => (
          <div key={i} className={i === idx ? 'contents' : 'hidden lg:contents'}>
            {c}
          </div>
        ))}
      </div>
    </div>
  )
}
