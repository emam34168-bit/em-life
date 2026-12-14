import React, { useEffect, useState } from 'react'
import { useApp } from '../store'

export default function ReleaseNotice() {
  const { lang, flushLocalChanges } = useApp()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const current = document.querySelector<HTMLMetaElement>('meta[name="em-life-release"]')?.content
    if (!current) return
    let stopped = false
    let checking = false
    let last = 0
    const check = async () => {
      if (checking || document.visibilityState !== 'visible' || !navigator.onLine || Date.now() - last < 15000) return
      checking = true
      last = Date.now()
      try {
        const response = await fetch(new URL('version.json', document.baseURI), { cache: 'no-store' })
        if (!response.ok) return
        const release = await response.json()
        if (!stopped && typeof release.id === 'string' && /^[a-f0-9]{20}$/.test(release.id)) setReady(release.id !== current)
      } catch { /* work normally while offline */ }
      finally { checking = false }
    }
    void check()
    const timer = window.setInterval(check, 60000)
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      stopped = true
      window.clearInterval(timer)
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  if (!ready) return null
  return (
    <div role="status" className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[13px]">
      <span>{lang === 'ar' ? 'فيه تحديث جديد لـ EM Life' : 'An EM Life update is ready'}</span>
      <button className="btn-ghost shrink-0" onClick={async () => { await flushLocalChanges(); window.location.reload() }}>
        {lang === 'ar' ? 'حدّث دلوقتي' : 'Update now'}
      </button>
    </div>
  )
}
