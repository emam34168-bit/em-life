import { useEffect, useState } from 'react'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useApp } from '../store'
import { useRouter } from '../router'
import { reconcileReminders, scheduleTestReminder, supportsDeviceReminders } from '../lib/nativeReminders'
import { clockParts, planReminders, reminderDefaults, reminderMeta, reminderRoutes, type ReminderSettings } from '../lib/reminderPlan'
import { Card, Field, Input, SectionHead, Toggle } from './ui'

export function DeviceReminderSync() {
  const { state, ready, notify, lang } = useApp()
  const { navigate } = useRouter()
  const enabled = supportsDeviceReminders()
  useEffect(() => {
    if (!enabled || !ready) return
    let closed = false
    const sub = LocalNotifications.addListener('localNotificationActionPerformed', action => {
      const route = reminderMeta(action.notification.extra)?.route
      if (!closed && route && reminderRoutes.has(route)) navigate(route)
    }).catch(() => undefined)
    return () => { closed = true; void sub.then(s => s?.remove()) }
  }, [enabled, ready, navigate])

  useEffect(() => {
    if (!enabled || !ready) return
    let failed = false
    const sync = () => {
      if (document.visibilityState !== 'visible') return
      void reconcileReminders(state.settings.onboarded ? planReminders(state) : []).catch(() => {
        if (!failed) {
          failed = true
          notify(lang === 'ar' ? 'تعذرت جدولة بعض الإشعارات.' : 'Could not schedule some reminders.')
        }
      })
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [enabled, ready, state, notify, lang])
  return null
}

export function DeviceReminderSettings() {
  const { state, lang, update } = useApp()
  const ar = lang === 'ar'
  const l = (a: string, e: string) => ar ? a : e
  const enabled = supportsDeviceReminders()
  const cfg = { ...reminderDefaults, ...state.settings.reminders }
  const [active, setActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!enabled) return
    let gone = false
    const check = () => void LocalNotifications.areEnabled().then(r => { if (!gone) setActive(r.value) }).catch(() => {})
    check()
    document.addEventListener('visibilitychange', check)
    return () => { gone = true; document.removeEventListener('visibilitychange', check) }
  }, [enabled])
  const change = (patch: Partial<ReminderSettings>) => update(d => {
    d.settings.reminders = { ...reminderDefaults, ...d.settings.reminders, ...patch }
  })

  const activate = async (test: boolean) => {
    if (busy || !enabled) return
    setBusy(true); setMessage('')
    try {
      const permission = await LocalNotifications.checkPermissions()
      const granted = permission.display === 'granted' ||
        (await LocalNotifications.requestPermissions()).display === 'granted'
      const available = granted && (await LocalNotifications.areEnabled()).value
      setActive(available)
      if (!available) {
        setMessage(l('اسمح بإشعارات EM Life من إعدادات أندرويد.', 'Allow EM Life notifications in Android settings.'))
        return
      }
      await reconcileReminders(planReminders(state))
      if (test) {
        await scheduleTestReminder(ar)
        setMessage(l('اتجدول إشعار تجريبي بعد حوالي ١٥ ثانية. ممكن تقفل التطبيق.', 'Test scheduled for about 15 seconds from now. You can close the app.'))
      } else setMessage(l('إشعارات الموبايل مفعّلة. اختار التنبيهات اللي تحبها.', 'Phone notifications are enabled. Choose your reminders.'))
    } catch {
      setMessage(l('الإشعار ما اتجدولش. راجع إعدادات الإشعارات وجرب تاني.', 'Could not schedule the notification. Check notification settings and try again.'))
    } finally { setBusy(false) }
  }

  const option = (key: 'tasks' | 'events' | 'morning' | 'evening', label: string, time?: 'morningAt' | 'eveningAt') => (
    <div className="rounded-xl bg-surface2/60 px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <Toggle label={label} checked={cfg[key]} onChange={v => change({ [key]: v })} />
      </div>
      {time && cfg[key] && <Field className="mt-2" label={l('وقت التنبيه', 'Reminder time')}>
        <Input type="time" value={cfg[time]} onChange={e => { if (clockParts(e.target.value)) change({ [time]: e.target.value }) }} />
      </Field>}
    </div>
  )

  return <Card className="p-5">
    <SectionHead title={l('إشعارات الموبايل', 'Phone notifications')} sub={l('تذكيرات على جهازك حتى لو مش فاتح التطبيق.', 'Reminders on this device when the app is not open.')} />
    {enabled ? <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!active && <button className="btn-primary" disabled={busy} onClick={() => void activate(false)}>{l('فعّل الإشعارات', 'Enable notifications')}</button>}
        <button className="btn-ghost" disabled={busy} onClick={() => void activate(true)}>{l('جرّب إشعار', 'Send a test')}</button>
      </div>
      <div className="space-y-2">
        {option('tasks', l('المهام', 'Tasks'))}
        {option('events', l('المواعيد', 'Calendar events'))}
        {option('morning', l('أذكار الصباح', 'Morning adhkar'), 'morningAt')}
        {option('evening', l('أذكار المساء', 'Evening adhkar'), 'eveningAt')}
        {(cfg.tasks || cfg.events) && <Field label={l('وقت التنبيه لو مفيش ساعة محددة', 'Time for reminders with no set hour')}>
          <Input type="time" value={cfg.untimedAt} onChange={e => { if (clockParts(e.target.value)) change({ untimedAt: e.target.value }) }} />
        </Field>}
      </div>
      <p className="mt-2 text-xs muted">{l('التوقيت حسب ساعة الموبايل. أندرويد ممكن يأخر بعض الإشعارات.', 'Uses your phone’s time zone. Android may delay some notifications.')}</p>
      {message && <p className="mt-2 text-sm" role="status">{message}</p>}
    </> : <p className="text-sm muted">{l('التنبيهات خارج التطبيق تحتاج إصدار أندرويد يدعم الإشعارات. النسخة الحالية على جهازك مش بتدعمها.', 'Reminders outside the app need an Android build with notification support. This version cannot schedule them.')}</p>}
  </Card>
}
