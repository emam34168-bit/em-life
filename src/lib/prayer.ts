import type { ISODate, PrayerName, PrayerSettings } from '../types'
import { dateAtTime, pad } from './dates'

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

function julianDay(y: number, m: number, d: number): number {
  let Y = y, M = m
  if (M <= 2) { Y -= 1; M += 12 }
  const A = Math.floor(Y / 100)
  const B = 2 - A + Math.floor(A / 4)
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5
}

function sunPosition(iso: ISODate) {
  const [y, m, d] = iso.split('-').map(Number)
  const jd = julianDay(y, m, d) + 0.5 // midday UT of the date
  const D = jd - 2451545.0
  const g = rad((357.529 + 0.98560028 * D) % 360)
  const q = (280.459 + 0.98564736 * D) % 360
  const L = rad(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const e = rad(23.439 - 0.00000036 * D)
  const RA = deg(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))) / 15
  let eqt = q / 15 - RA
  if (eqt > 12) eqt -= 24
  if (eqt < -12) eqt += 24
  const decl = deg(Math.asin(Math.sin(e) * Math.sin(L)))
  return { decl, eqt }
}

export const METHODS: Record<PrayerSettings['method'], { fajr: number; isha: number; ishaInterval?: number; label: { en: string; ar: string } }> = {
  egyptian: { fajr: 19.5, isha: 17.5, label: { en: 'Egyptian General Authority of Survey', ar: 'الهيئة المصرية العامة للمساحة' } },
  mwl: { fajr: 18, isha: 17, label: { en: 'Muslim World League', ar: 'رابطة العالم الإسلامي' } },
  umm: { fajr: 18.5, isha: 0, ishaInterval: 90, label: { en: 'Umm al-Qura, Makkah', ar: 'أم القرى، مكة المكرمة' } },
  isna: { fajr: 15, isha: 15, label: { en: 'Islamic Society of North America', ar: 'الجمعية الإسلامية لأمريكا الشمالية' } },
}

export interface PrayerTimes {
  fajr: Date; sunrise: Date; dhuhr: Date; asr: Date; maghrib: Date; isha: Date
}

/** Solar prayer times, computed locally (no network). Returns Date objects in real time. */
export function prayerTimes(iso: ISODate, s: Pick<PrayerSettings, 'lat' | 'lon' | 'method' | 'adjustments'>): PrayerTimes {
  const { decl, eqt } = sunPosition(iso)
  const lat = s.lat, lon = s.lon
  const m = METHODS[s.method] ?? METHODS.egyptian

  const noonUTC = 12 - lon / 15 - eqt // hours UT

  const hourAngle = (altitude: number): number | null => {
    const cosH = (Math.sin(rad(altitude)) - Math.sin(rad(lat)) * Math.sin(rad(decl))) /
      (Math.cos(rad(lat)) * Math.cos(rad(decl)))
    if (cosH > 1 || cosH < -1) return null
    return deg(Math.acos(cosH)) / 15
  }

  const asrAltitude = deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(lat - decl)))))) // shadow factor 1 (Shafi'i)
  const hSunrise = hourAngle(-0.833) ?? 6
  const hFajr = hourAngle(-m.fajr) ?? 6.5
  const hAsr = hourAngle(asrAltitude) ?? 3.5
  const hMaghrib = hSunrise
  const hIsha = m.ishaInterval ? 0 : (hourAngle(-m.isha) ?? 6.5)

  const toDate = (utcHours: number): Date => {
    const [y, mo, d] = iso.split('-').map(Number)
    const ms = Date.UTC(y, mo - 1, d) + utcHours * 3600000
    return new Date(ms)
  }
  const adj = (name: PrayerName) => (s.adjustments?.[name] ?? 0)

  const dhuhrUTC = noonUTC + adj('dhuhr') / 60
  const maghribUTC = noonUTC + hMaghrib + adj('maghrib') / 60
  const ishaUTC = m.ishaInterval ? maghribUTC + m.ishaInterval / 60 + adj('isha') / 60 : noonUTC + hIsha + adj('isha') / 60

  return {
    fajr: toDate(noonUTC - hFajr + adj('fajr') / 60),
    sunrise: toDate(noonUTC - hSunrise + adj('sunrise') / 60),
    dhuhr: toDate(dhuhrUTC),
    asr: toDate(noonUTC + hAsr + adj('asr') / 60),
    maghrib: toDate(maghribUTC),
    isha: toDate(ishaUTC),
  }
}

export const PRAYER_ORDER: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
export const FARD_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

export function nextPrayer(times: PrayerTimes, now = new Date()): { name: PrayerName; at: Date; msLeft: number } {
  const list: [PrayerName, Date][] = [
    ['fajr', times.fajr], ['sunrise', times.sunrise], ['dhuhr', times.dhuhr],
    ['asr', times.asr], ['maghrib', times.maghrib], ['isha', times.isha],
  ]
  for (const [name, at] of list) {
    if (at.getTime() > now.getTime()) return { name, at, msLeft: at.getTime() - now.getTime() }
  }
  // after isha -> tomorrow's fajr
  const tomorrow = new Date(times.fajr.getTime() + 86400000)
  return { name: 'fajr', at: tomorrow, msLeft: tomorrow.getTime() - now.getTime() }
}

/** Qibla bearing in degrees from true north. */
export function qiblaBearing(lat: number, lon: number): number {
  const kLat = 21.4225, kLon = 39.8262
  const dLon = rad(kLon - lon)
  const y = Math.sin(dLon) * Math.cos(rad(kLat))
  const x = Math.cos(rad(lat)) * Math.sin(rad(kLat)) - Math.sin(rad(lat)) * Math.cos(rad(kLat)) * Math.cos(dLon)
  return (deg(Math.atan2(y, x)) + 360) % 360
}

/** Distance to Makkah in km (haversine). */
export function distanceToMakkah(lat: number, lon: number): number {
  const R = 6371
  const dLat = rad(21.4225 - lat), dLon = rad(39.8262 - lon)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(21.4225)) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(a)))
}

/** Countdown helper: ms -> {h, m, s} */
export function splitCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 }
}

/** format a Date as HH:mm in Cairo wall clock */
export function prayerClock(d: Date): string {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false })
  const parts = fmt.formatToParts(d)
  const h = parts.find(p => p.type === 'hour')?.value ?? '00'
  const m = parts.find(p => p.type === 'minute')?.value ?? '00'
  return `${pad(Number(h) % 24)}:${pad(Number(m))}`
}
