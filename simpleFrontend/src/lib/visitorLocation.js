import { useEffect, useState } from 'react'
import api from '../api/client'

// The visitor's chosen city. Kept only in this browser; nothing is sent unless
// the visitor asks us to find the nearest city.
export const VISITOR_CITY_KEY = 'aji_visitor_city'
const CHANGED_EVENT = 'aji_visitor_city_changed'

export function getVisitorCity() {
  try {
    const raw = localStorage.getItem(VISITOR_CITY_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setVisitorCity(city) {
  try {
    if (city) localStorage.setItem(VISITOR_CITY_KEY, JSON.stringify(city))
    else localStorage.removeItem(VISITOR_CITY_KEY)
    window.dispatchEvent(new Event(CHANGED_EVENT))
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
}

export function useVisitorCity() {
  const [city, setCity] = useState(getVisitorCity)
  useEffect(() => {
    const onChange = () => setCity(getVisitorCity())
    window.addEventListener(CHANGED_EVENT, onChange)
    return () => window.removeEventListener(CHANGED_EVENT, onChange)
  }, [])
  return city
}

// Asks the browser for the position once, then returns the nearest city.
// Rejects with a reason the UI can show.
export function detectNearestCity() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('unsupported'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api.get('/v1/location/nearest', {
            params: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          })
          if (res.data?.data) resolve(res.data.data)
          else reject(new Error('no-city'))
        } catch (err) {
          reject(err)
        }
      },
      (err) => reject(err.code === 1 ? new Error('denied') : new Error('unavailable')),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    )
  })
}
