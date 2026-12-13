import type { Lang } from '../types'

const LOCALE: Record<Lang, string> = { en: 'en-EG', ar: 'ar-EG' }

export function money(n: number, lang: Lang, currency = 'EGP', compact = false): string {
  const abs = Math.abs(n)
  if (compact && abs >= 1000) {
    try {
      return new Intl.NumberFormat(LOCALE[lang], {
        style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1,
      }).format(n)
    } catch {
      const v = abs >= 1_000_000 ? abs / 1_000_000 : abs / 1000
      const suffix = abs >= 1_000_000 ? 'M' : 'k'
      return `${n < 0 ? '-' : ''}${new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 1 }).format(v)}${suffix} ${currency}`
    }
  }
  try {
    return new Intl.NumberFormat(LOCALE[lang], {
      style: 'currency', currency, maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    }).format(n)
  } catch {
    return `${new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(n)} ${currency}`
  }
}

export function num(n: number, lang: Lang, digits = 0): string {
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n)
}

export function pct(n: number, lang: Lang): string {
  return `${num(Math.round(n), lang)}%`
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function pluralDays(n: number, lang: Lang) {
  if (lang === 'ar') return n === 1 ? 'يوم' : n === 2 ? 'يومان' : `${n} أيام`
  return n === 1 ? 'day' : `${n} days`
}
