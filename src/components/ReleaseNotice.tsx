import { useEffect } from 'react'
import { useApp } from '../store'

const checkEveryMs = 20000
const quietMs = 5000
const retryAfterMs = 120000
const attemptKey = 'em-life:auto-update-attempt'

function mayReload() {
  const focused = document.activeElement
  return document.visibilityState === 'visible' && navigator.onLine &&
    !document.querySelector('[role="dialog"],[aria-modal="true"],[data-em-update-block="true"]') &&
    !focused?.closest('input, textarea, select, [contenteditable="true"]')
}

export default function ReleaseNotice() {
  const { flushLocalChanges } = useApp()
  useEffect(() => {
    const current = document.querySelector<HTMLMetaElement>('meta[name="em-life-release"]')?.content
    if (!current) return
    const site = new URL('.', document.baseURI)
    let stopped = false, checking = false, reloading = false
    let candidate = '', localAttempt = '', localAttemptAt = 0
    let lastInput = Date.now()
    const clearIfRecentInput = () => { lastInput = Date.now() }
    const check = async () => {
      if (checking || stopped || document.visibilityState !== 'visible' || !navigator.onLine) return
      checking = true
      try {
        const response = await fetch(new URL('version.json', site), { cache: 'no-store' })
        if (!response.ok) return
        const release = await response.json()
        if (!stopped && typeof release.id === 'string' && /^[a-f0-9]{20}$/.test(release.id)) {
          candidate = release.id === current ? '' : release.id
        }
      } catch { /* stay on the current working version */ }
      finally { checking = false }
    }

    const apply = async () => {
      if (stopped || reloading || !candidate || !mayReload() || Date.now() - lastInput < quietMs) return
      const target = candidate
      if (localAttempt === target && Date.now() - localAttemptAt < retryAfterMs) return
      try {
        const attempt = sessionStorage.getItem(attemptKey)?.split(':')
        if (attempt?.[0] === target && Date.now() - Number(attempt[1]) < retryAfterMs) return
      } catch { /* the same-page backoff still applies */ }
      reloading = true
      localAttempt = target
      localAttemptAt = Date.now()
      try {
        // Pages/CDN can serve version.json before the matching shell has arrived.
        const response = await fetch(site, { cache: 'no-store' })
        if (!response.ok) return
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
        if (doc.querySelector('meta[name="em-life-release"]')?.getAttribute('content') !== target) return
        if (stopped || !mayReload() || Date.now() - lastInput < quietMs) return
        await flushLocalChanges()
        if (stopped || !mayReload() || Date.now() - lastInput < quietMs) return
        try { sessionStorage.setItem(attemptKey, target + ':' + Date.now()) } catch { /* storage may be unavailable */ }
        window.location.reload()
      } catch { /* defer rather than disturbing the current session */ }
      finally { reloading = false }
    }

    void check()
    const versionTimer = window.setInterval(check, checkEveryMs)
    const applyTimer = window.setInterval(apply, 1000)
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', check)
    const events = ['pointerdown', 'keydown', 'input', 'scroll']
    events.forEach(event => document.addEventListener(event, clearIfRecentInput, { passive: true, capture: true }))
    return () => {
      stopped = true
      window.clearInterval(versionTimer)
      window.clearInterval(applyTimer)
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', check)
      events.forEach(event => document.removeEventListener(event, clearIfRecentInput, true))
    }
  }, [flushLocalChanges])
  return null
}
