import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { notificationChanges, reminderOwner, type Reminder } from './reminderPlan'

export const supportsDeviceReminders = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('LocalNotifications')

let queue: Promise<unknown> = Promise.resolve()
function enqueue<T>(action: () => Promise<T>) {
  const next = queue.then(action)
  queue = next.catch(() => undefined)
  return next
}

const channelId = 'em-life-reminders'
const ensureChannel = () => LocalNotifications.createChannel({
  id: channelId, name: 'EM Life', importance: 4, visibility: 0, vibration: true,
})

export const reconcileReminders = (wanted: Reminder[]) => enqueue(async () => {
  if (!supportsDeviceReminders()) return
  const { display } = await LocalNotifications.checkPermissions()
  if (display !== 'granted') return
  const { notifications } = await LocalNotifications.getPending()
  const { obsolete, schedule } = notificationChanges(wanted, notifications)
  if (obsolete.length) await LocalNotifications.cancel({ notifications: obsolete })
  if (schedule.length) {
    await ensureChannel()
    const fresh = schedule.filter(n => !n.schedule.at || n.schedule.at.getTime() > Date.now())
    if (fresh.length) await LocalNotifications.schedule({ notifications: fresh })
  }
})

export const scheduleTestReminder = (arabic: boolean) => enqueue(async () => {
  await ensureChannel()
  const { notifications } = await LocalNotifications.getPending()
  const id = 1_549_999_999
  if (notifications.some(n => n.id === id)) await LocalNotifications.cancel({ notifications: [{ id }] })
  await LocalNotifications.schedule({ notifications: [{
    id, title: 'EM Life', body: arabic ? 'إشعار تجريبي من التطبيق.' : 'Test notification from the app.',
    schedule: { at: new Date(Date.now() + 15_000), allowWhileIdle: true },
    channelId, extra: { owner: reminderOwner, key: 'test', route: '/settings' },
  }] })
})
