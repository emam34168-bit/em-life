import type { AppState } from '../types'

export interface ReminderSettings {
  tasks: boolean
  events: boolean
  morning: boolean
  evening: boolean
  untimedAt: string
  morningAt: string
  eveningAt: string
}

export const reminderDefaults: ReminderSettings = {
  tasks: false, events: false, morning: false, evening: false,
  untimedAt: '09:00', morningAt: '07:00', eveningAt: '18:00',
}

export type ReminderRoute = '/tasks' | '/work/tasks' | '/calendar' | '/deen?tab=adhkar&set=morning' | '/deen?tab=adhkar&set=evening' | '/settings'
export interface Reminder {
  key: string
  title: string
  body: string
  route: ReminderRoute
  at?: Date
  daily?: { hour: number; minute: number }
}

export function clockParts(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return
  const [hour, minute] = time.split(':').map(Number)
  return { hour, minute }
}

function localDue(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !clockParts(time)) return
  const at = new Date(date + 'T' + time + ':00')
  // Reject invalid calendar dates rather than allowing JS to roll them into the next month.
  const [y, m, d] = date.split('-').map(Number)
  if (at.getFullYear() === y && at.getMonth() + 1 === m && at.getDate() === d) return at
}

export function planReminders(state: AppState, now = new Date()): Reminder[] {
  const cfg = { ...reminderDefaults, ...state.settings.reminders }
  const ar = state.settings.lang === 'ar'
  const scheduled: Reminder[] = []
  function add(key: string, title: string, body: string, route: ReminderRoute, date: string, time: string) {
    const at = localDue(date, time)
    if (at && at.getTime() > now.getTime()) scheduled.push({ key, title, body, route, at })
  }
  if (cfg.tasks) for (const task of state.tasks) {
    if (task.archivedAt || task.status === 'done' || !task.due) continue
    add('task:' + task.id, ar ? 'تذكير بمهمة' : 'Task reminder', ar ? 'عندك مهمة ميعادها دلوقتي.' : 'A task is due now.', '/work/tasks', task.due, task.time || cfg.untimedAt)
  }
  if (cfg.events) for (const event of state.events) {
    add('event:' + event.id, ar ? 'تذكير بميعاد' : 'Calendar reminder', ar ? 'عندك ميعاد دلوقتي.' : 'An event is starting now.', '/calendar', event.date, event.start || cfg.untimedAt)
  }
  const result = scheduled.sort((a, b) => a.at!.getTime() - b.at!.getTime() || a.key.localeCompare(b.key)).slice(0, 48)
  function daily(key: string, title: string, time: string, route: ReminderRoute) {
    const parts = clockParts(time)
    if (parts) result.push({ key, title, body: ar ? 'افتح التطبيق واقرأ الأذكار.' : 'Open the app to read your adhkar.', route, daily: parts })
  }
  if (cfg.morning) daily('morning', ar ? 'أذكار الصباح' : 'Morning adhkar', cfg.morningAt, '/deen?tab=adhkar&set=morning')
  if (cfg.evening) daily('evening', ar ? 'أذكار المساء' : 'Evening adhkar', cfg.eveningAt, '/deen?tab=adhkar&set=evening')
  return result
}

export const reminderOwner = 'em-life-reminders-v1'
export const reminderRoutes: ReadonlySet<string> = new Set(['/tasks', '/work/tasks', '/calendar', '/deen?tab=adhkar&set=morning', '/deen?tab=adhkar&set=evening', '/settings'])
export interface PendingReminder { id: number; extra?: unknown }
export function reminderMeta(extra: unknown) {
  if (!extra || typeof extra !== 'object' || !('owner' in extra) || extra.owner !== reminderOwner) return
  const e = extra as Partial<{ key: string; route: string; signature: string }>
  return typeof e.key === 'string' ? e : undefined
}

export function notificationChanges(wanted: Reminder[], pending: PendingReminder[]) {
  const reserved = new Set(pending.map(n => n.id))
  const obsolete: { id: number }[] = []
  const queue = new Map(wanted.map(item => [item.key, item] as const))
  const schedule = []
  const signatureOf = (n: Reminder) => JSON.stringify([n.title, n.body, n.route, n.at?.getTime(), n.daily])
  for (const item of pending) {
    const meta = reminderMeta(item.extra)
    if (!meta || !meta.key || meta.key === 'test') continue
    const target = queue.get(meta.key)
    if (target && signatureOf(target) === meta.signature) queue.delete(meta.key)
    else obsolete.push({ id: item.id })
  }
  for (const item of queue.values()) {
    let id = 1_550_000_000
    while (reserved.has(id)) id++
    reserved.add(id)
    schedule.push({
      id, title: item.title, body: item.body,
      extra: { owner: reminderOwner, key: item.key, route: item.route, signature: signatureOf(item) },
      schedule: item.at ? { at: item.at, allowWhileIdle: true } : { on: { ...item.daily, second: 0 }, allowWhileIdle: true },
      channelId: 'em-life-reminders',
    })
  }
  return { obsolete, schedule }
}
