import { useEffect, useState } from 'react'
import api from '../api/client'

const ID_KEY = 'aji_visitor_id'
const SENT_KEY = 'aji_visit_sent'

// A random id kept in this browser only. The server stores a keyed hash of it, once per day.
function visitorId() {
  let id = localStorage.getItem(ID_KEY)
  if (!id || id.length < 16) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
    localStorage.setItem(ID_KEY, id)
  }
  return id
}

// Registers this visit once per browser session, then returns the server totals: { total, today }.
export default function useSiteVisits() {
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    let active = true
    const alreadySent = sessionStorage.getItem(SENT_KEY) === '1'
    const request = alreadySent
      ? api.get('/v1/visits/summary').then((r) => r.data)
      : api.post('/v1/visits', { visitor_id: visitorId() }).then((r) => {
          sessionStorage.setItem(SENT_KEY, '1')
          return r.data
        })

    request
      .then((data) => {
        if (active) setSummary(data)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  return summary
}
