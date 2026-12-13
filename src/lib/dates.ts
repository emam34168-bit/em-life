import type { ISODate } from '../types'

export const APP_TZ = 'Africa/Cairo'

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
    : Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const pad = (n: number) => String(n).padStart(2, '0')

/** Offset (minutes east of UTC) of an IANA timezone at a given instant. */
export function tzOffsetMinutes(date: Date, tz = APP_TZ): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const parts = dtf.formatToParts(date)
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value || 0)
  const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'))
  return Math.round((asUTC - date.getTime()) / 60000)
}

export interface TZNow { y: number; m: number; d: number; h: number; min: number; s: number; iso: ISODate; minutes: number }

export function nowInTz(date = new Date(), tz = APP_TZ): TZNow {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const p = dtf.formatToParts(date)
  const g = (t: string) => Number(p.find(x => x.type === t)?.value || 0)
  const y = g('year'), m = g('month'), d = g('day'), h = g('hour') % 24, min = g('minute'), s = g('second')
  return { y, m, d, h, min, s, iso: `${y}-${pad(m)}-${pad(d)}`, minutes: h * 60 + min }
}

export const todayISO = (date = new Date()): ISODate => nowInTz(date).iso

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseISO(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

export function addMonths(iso: ISODate, n: number): ISODate {
  const d = parseISO(iso)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const max = daysInMonth(d.getFullYear(), d.getMonth() + 1)
  d.setDate(Math.min(day, max))
  return toISODate(d)
}

export const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate()
export const monthKey = (iso: ISODate) => iso.slice(0, 7)
export const startOfMonth = (iso: ISODate) => iso.slice(0, 7) + '-01'
export const endOfMonth = (iso: ISODate) => {
  const [y, m] = iso.split('-').map(Number)
  return `${y}-${pad(m)}-${pad(daysInMonth(y, m))}`
}
export const weekday = (iso: ISODate) => parseISO(iso).getDay()
export const diffDays = (a: ISODate, b: ISODate) =>
  Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86400000)

export function startOfWeek(iso: ISODate, weekStartsOn = 6): ISODate {
  const wd = weekday(iso)
  return addDays(iso, -((wd - weekStartsOn + 7) % 7))
}

/** Build a Date for a wall-clock time (HH:mm) on an ISO date in a timezone. */
export function dateAtTime(iso: ISODate, time: string, tz = APP_TZ): Date {
  const [y, m, d] = iso.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  let ts = Date.UTC(y, m - 1, d, hh, mm, 0)
  // correct for the timezone offset (two passes handles DST edges)
  for (let i = 0; i < 2; i++) {
    const off = tzOffsetMinutes(new Date(ts), tz)
    ts = Date.UTC(y, m - 1, d, hh, mm, 0) - off * 60000
  }
  return new Date(ts)
}

export const hhmmToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
export const minutesToHHMM = (mins: number) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
export const minutesBetween = (a: string, b: string) => hhmmToMinutes(b) - hhmmToMinutes(a)

export function fmtDate(iso: ISODate, lang: 'en' | 'ar', opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: APP_TZ, ...opts }).format(parseISO(iso))
}
export function fmtDateFull(iso: ISODate, lang: 'en' | 'ar') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: APP_TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(parseISO(iso))
}
export function fmtClock(d: Date, lang: 'en' | 'ar', withSeconds = false) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: APP_TZ, hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}), hour12: true,
  }).format(d)
}

export function relativeDay(iso: ISODate, lang: 'en' | 'ar', today = todayISO()): string {
  const d = diffDays(iso, today)
  if (d === 0) return lang === 'ar' ? 'اليوم' : 'Today'
  if (d === 1) return lang === 'ar' ? 'غداً' : 'Tomorrow'
  if (d === -1) return lang === 'ar' ? 'أمس' : 'Yesterday'
  if (d > 1 && d < 7) return lang === 'ar' ? `بعد ${d} أيام` : `in ${d} days`
  if (d < -1 && d > -7) return lang === 'ar' ? `منذ ${Math.abs(d)} أيام` : `${Math.abs(d)}d ago`
  return fmtDate(iso, lang)
}
