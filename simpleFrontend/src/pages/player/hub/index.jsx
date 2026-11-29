import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import Requests from '../requests'
import Applications from '../applications'

// One place for everything the player sent or received: requests to teams, and applications from managers.
// The active tab lives in the URL (?tab=applications), so links and back navigation keep the right tab.
export default function PlayerRequestsHub() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const active = params.get('tab') === 'applications' ? 'applications' : 'requests'

  const tabs = [
    { key: 'requests', label: t('player.hub.tabRequests', 'طلباتي للانضمام') },
    { key: 'applications', label: t('player.hub.tabApplications', 'طلبات وصلتني') },
  ]

  const select = (key) => {
    const next = new URLSearchParams(params)
    if (key === 'requests') next.delete('tab')
    else next.set('tab', key)
    setParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div role="tablist" aria-label={t('player.hub.label', 'طلباتي')} className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            onClick={() => select(tab.key)}
            className={`min-h-11 shrink-0 rounded-2xl px-4 text-sm font-bold transition-colors ${
              active === tab.key ? 'bg-lime text-lime-ink' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {active === 'applications' ? <Applications /> : <Requests />}
    </div>
  )
}
