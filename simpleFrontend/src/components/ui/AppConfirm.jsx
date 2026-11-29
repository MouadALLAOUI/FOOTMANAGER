import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from './ConfirmDialog'

// One confirmation dialog for the whole app. Call sites use:  if (!(await appConfirm(message))) return
// The provider registers itself as the bridge, so no call site needs a hook.
let bridge = null

export function appConfirm(message, options = {}) {
  if (bridge) return bridge(message, options)
  // Fallback before the provider mounts (should not happen in the app).
  return Promise.resolve(window.confirm(message))
}

export function AppConfirmProvider({ children }) {
  const { t } = useTranslation()
  const [request, setRequest] = useState(null)
  const resolverRef = useRef(null)

  const settle = useCallback((ok) => {
    const resolve = resolverRef.current
    resolverRef.current = null
    setRequest(null)
    if (resolve) resolve(ok)
  }, [])

  useEffect(() => {
    bridge = (message, options) =>
      new Promise((resolve) => {
        // A new question replaces an unanswered one, which counts as "no".
        if (resolverRef.current) resolverRef.current(false)
        resolverRef.current = resolve
        setRequest({ message: String(message), ...options })
      })
    return () => {
      bridge = null
    }
  }, [])

  return (
    <>
      {children}
      <ConfirmDialog
        open={request !== null}
        onClose={() => settle(false)}
        onConfirm={() => settle(true)}
        title={request?.title ?? t('common.confirm', 'تأكيد')}
        description={request?.message ?? ''}
        confirmLabel={request?.confirmLabel ?? t('common.confirm', 'تأكيد')}
        cancelLabel={t('common.cancel', 'إلغاء')}
        tone={request?.tone ?? 'danger'}
      />
    </>
  )
}
