import type { ISODate } from '../types'
import { addDays, parseISO, todayISO } from './dates'

export const HIJRI_MONTHS: { en: string; ar: string }[] = [
  { en: 'Muharram', ar: 'محرم' },
  { en: 'Safar', ar: 'صفر' },
  { en: "Rabi' al-Awwal", ar: 'ربيع الأول' },
  { en: "Rabi' al-Thani", ar: 'ربيع الآخر' },
  { en: 'Jumada al-Ula', ar: 'جمادى الأولى' },
  { en: 'Jumada al-Akhirah', ar: 'جمادى الآخرة' },
  { en: 'Rajab', ar: 'رجب' },
  { en: "Sha'ban", ar: 'شعبان' },
  { en: 'Ramadan', ar: 'رمضان' },
  { en: 'Shawwal', ar: 'شوال' },
  { en: "Dhu al-Qi'dah", ar: 'ذو القعدة' },
  { en: 'Dhu al-Hijjah', ar: 'ذو الحجة' },
]

export interface HijriDate { y: number; m: number; d: number }

const fmtCache = new Map<string, Intl.DateTimeFormat>()
function hijriFormatter() {
  let f = fmtCache.get('h')
  if (!f) {
    f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' })
    fmtCache.set('h', f)
  }
  return f
}

export function hijriOf(iso: ISODate, offsetDays = 0): HijriDate {
  const date = parseISO(offsetDays ? addDays(iso, offsetDays) : iso)
  const parts = hijriFormatter().formatToParts(date)
  const g = (t: string) => Number(parts.find(p => p.type === t)?.value.replace(/[^\d]/g, '') || 0)
  return { y: g('year'), m: g('month'), d: g('day') }
}

export function hijriLabel(iso: ISODate, lang: 'en' | 'ar', offsetDays = 0): string {
  const h = hijriOf(iso, offsetDays)
  const month = HIJRI_MONTHS[h.m - 1]
  if (!month) return ''
  return lang === 'ar' ? `${h.d} ${month.ar} ${h.y} هـ` : `${h.d} ${month.en} ${h.y} AH`
}

export interface Occasion { key: string; nameEn: string; nameAr: string; date: ISODate; emoji: string }

const OCCASIONS: { m: number; d: number; key: string; nameEn: string; nameAr: string; emoji: string }[] = [
  { m: 1, d: 1, key: 'new-year', nameEn: 'Islamic New Year', nameAr: 'رأس السنة الهجرية', emoji: '🌙' },
  { m: 1, d: 10, key: 'ashura', nameEn: 'Ashura', nameAr: 'عاشوراء', emoji: '🤲' },
  { m: 3, d: 12, key: 'mawlid', nameEn: 'Mawlid an-Nabi', nameAr: 'المولد النبوي', emoji: '🕌' },
  { m: 7, d: 27, key: 'isra', nameEn: "Isra' and Mi'raj", nameAr: 'الإسراء والمعراج', emoji: '✨' },
  { m: 8, d: 15, key: 'mid-shaban', nameEn: "Mid-Sha'ban", nameAr: 'ليلة النصف من شعبان', emoji: '🌙' },
  { m: 9, d: 1, key: 'ramadan', nameEn: 'First day of Ramadan', nameAr: 'أول رمضان', emoji: '🌙' },
  { m: 9, d: 27, key: 'laylat-qadr', nameEn: 'Laylat al-Qadr (likely)', nameAr: 'ليلة القدر (المُرجّحة)', emoji: '✨' },
  { m: 10, d: 1, key: 'eid-fitr', nameEn: 'Eid al-Fitr', nameAr: 'عيد الفطر', emoji: '🎉' },
  { m: 12, d: 9, key: 'arafah', nameEn: 'Day of Arafah', nameAr: 'يوم عرفة', emoji: '🕋' },
  { m: 12, d: 10, key: 'eid-adha', nameEn: 'Eid al-Adha', nameAr: 'عيد الأضحى', emoji: '🎉' },
]

/** Islamic occasions falling between two dates (inclusive), scanned by Hijri day. */
export function occasionsBetween(from: ISODate, to: ISODate, offsetDays = 0): Occasion[] {
  const out: Occasion[] = []
  let cursor = from
  let guard = 0
  while (cursor <= to && guard < 400) {
    const h = hijriOf(cursor, offsetDays)
    for (const o of OCCASIONS) {
      if (o.m === h.m && o.d === h.d) out.push({ ...o, date: cursor })
    }
    cursor = addDays(cursor, 1)
    guard++
  }
  return out
}

export function nextOccasion(key: string, from = todayISO(), offsetDays = 0): ISODate | null {
  let cursor = from
  for (let i = 0; i < 400; i++) {
    const h = hijriOf(cursor, offsetDays)
    const o = OCCASIONS.find(x => x.key === key)
    if (o && o.m === h.m && o.d === h.d) return cursor
    cursor = addDays(cursor, 1)
  }
  return null
}

export const RAMADAN = { key: 'ramadan', nameEn: 'Ramadan', nameAr: 'رمضان' }

export function isRamadan(iso: ISODate, offsetDays = 0) {
  return hijriOf(iso, offsetDays).m === 9
}

/** Egyptian public holidays that fall on a fixed Gregorian date. */
export function egyptHolidays(year: number): { date: ISODate; nameEn: string; nameAr: string }[] {
  return [
    { date: `${year}-01-07`, nameEn: 'Coptic Christmas', nameAr: 'عيد الميلاد المجيد' },
    { date: `${year}-01-25`, nameEn: 'January 25 Revolution / Police Day', nameAr: 'ثورة 25 يناير / عيد الشرطة' },
    { date: `${year}-04-25`, nameEn: 'Sinai Liberation Day', nameAr: 'عيد تحرير سيناء' },
    { date: `${year}-05-01`, nameEn: 'Labour Day', nameAr: 'عيد العمال' },
    { date: `${year}-06-30`, nameEn: 'June 30 Revolution', nameAr: 'ثورة 30 يونيو' },
    { date: `${year}-07-23`, nameEn: 'July 23 Revolution', nameAr: 'ثورة 23 يوليو' },
    { date: `${year}-10-06`, nameEn: 'Armed Forces Day', nameAr: 'عيد القوات المسلحة' },
  ]
}

export function isWhiteDay(iso: ISODate, offsetDays = 0) {
  const d = hijriOf(iso, offsetDays).d
  return d === 13 || d === 14 || d === 15
}
