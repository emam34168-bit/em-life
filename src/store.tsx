import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { AppState, Category, ID, Lang, Settings, Theme } from './types'
import { todayISO, uid } from './lib/dates'
import { createPersister } from './lib/sync'
import { loadState, clearState, saveState } from './lib/db'
import { translate, type TKey } from './i18n'
import { money as fmtMoney } from './lib/format'

export const DEFAULT_WIDGETS = [
  'balance', 'money', 'prayer', 'tasks', 'bills', 'deadlines',
  'projects', 'leave', 'habits', 'activity', 'goals', 'quran', 'allowance',
]

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c-food', key: 'food', nameEn: 'Food & drinks', nameAr: 'أكل وشرب', color: '#F97316', icon: 'utensils', kind: 'expense' },
  { id: 'c-transport', key: 'transport', nameEn: 'Transportation', nameAr: 'مواصلات', color: '#38BDF8', icon: 'car', kind: 'expense' },
  { id: 'c-shopping', key: 'shopping', nameEn: 'Shopping', nameAr: 'تسوق', color: '#A78BFA', icon: 'shopping-bag', kind: 'expense' },
  { id: 'c-rent', key: 'rent', nameEn: 'Rent & housing', nameAr: 'إيجار وسكن', color: '#F43F5E', icon: 'home', kind: 'expense' },
  { id: 'c-family', key: 'family', nameEn: 'Family', nameAr: 'العائلة', color: '#FB7185', icon: 'users', kind: 'expense' },
  { id: 'c-health', key: 'health', nameEn: 'Health', nameAr: 'صحة', color: '#2DD4BF', icon: 'heart-pulse', kind: 'expense' },
  { id: 'c-fun', key: 'fun', nameEn: 'Entertainment', nameAr: 'ترفيه', color: '#FACC15', icon: 'gamepad-2', kind: 'expense' },
  { id: 'c-subs', key: 'subs', nameEn: 'Subscriptions', nameAr: 'اشتراكات', color: '#818CF8', icon: 'repeat', kind: 'expense' },
  { id: 'c-internet', key: 'internet', nameEn: 'Internet & mobile', nameAr: 'إنترنت وموبايل', color: '#22D3EE', icon: 'wifi', kind: 'expense' },
  { id: 'c-education', key: 'education', nameEn: 'Education', nameAr: 'تعليم', color: '#34D399', icon: 'graduation-cap', kind: 'expense' },
  { id: 'c-gym', key: 'gym', nameEn: 'Gym', nameAr: 'جيم', color: '#4ADE80', icon: 'dumbbell', kind: 'expense' },
  { id: 'c-charity', key: 'charity', nameEn: 'Charity & Sadaqah', nameAr: 'صدقة', color: '#3DF0A5', icon: 'hand-heart', kind: 'expense' },
  { id: 'c-other', key: 'other', nameEn: 'Other', nameAr: 'أخرى', color: '#94A3B8', icon: 'circle-ellipsis', kind: 'expense' },
  { id: 'c-salary', key: 'salary', nameEn: 'Salary', nameAr: 'راتب', color: '#22C55E', icon: 'briefcase', kind: 'income' },
  { id: 'c-freelance', key: 'freelance', nameEn: 'Freelance income', nameAr: 'دخل فريلانس', color: '#3DF0A5', icon: 'palette', kind: 'income' },
  { id: 'c-other-income', key: 'other-income', nameEn: 'Other income', nameAr: 'دخل آخر', color: '#16A34A', icon: 'plus-circle', kind: 'income' },
]

export function defaultSettings(): Settings {
  return {
    name: '',
    lang: 'en',
    theme: 'dark',
    currency: 'EGP',
    hijriOffset: 0,
    work: {
      companyName: '',
      start: '09:00',
      end: '17:00',
      days: [0, 1, 2, 3, 4],
      weekend: [5, 6],
      annualLeave: 21,
      salary: 0,
      graceMinutes: 15,
      dailyHours: 8,
      overtimeRate: 1.5,
    },
    prayer: {
      city: 'Cairo',
      country: 'Egypt',
      lat: 30.0444,
      lon: 31.2357,
      method: 'egyptian',
      adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      remindersBefore: [15],
      salawatEnabled: true,
      salawatInterval: 60,
    },
    monthlyBudget: 0,
    budgetAlerts: true,
    fitness: {
      weeklyTarget: 4,
      weeklyPlan: {},
      football: { weekday: 4, time: '', location: '', playedWith: '' },
    },
    onboarded: false,
    dashboard: {
      widgets: DEFAULT_WIDGETS.map((id, i) => ({
        id, visible: true, order: i,
        size: id === 'balance' || id === 'money' || id === 'activity' ? 'full' : 'half',
      })),
    },
  }
}

export function defaultState(): AppState {
  const now = new Date().toISOString()
  return {
    version: 1,
    meta: { createdAt: now, updatedAt: now },
    settings: defaultSettings(),
    accounts: [
      { id: uid(), name: 'Cash', type: 'cash', openingBalance: 0, color: '#3DF0A5', createdAt: now },
    ],
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    savings: [],
    tasks: [],
    clients: [],
    projects: [],
    bills: [],
    attendance: [],
    leaves: [],
    prayerLog: {},
    adhkarLog: {},
    tasbeeh: { count: 0, target: 33, total: 0 },
    quran: { goalPerDay: 5, log: {}, bookmarks: [], surahProgress: {} },
    duas: { favorites: [] },
    goals: [],
    habits: [],
    events: [],
    workouts: [],
    templates: [],
    matches: [],
    focus: [],
  }
}

type Updater = (recipe: (draft: AppState) => void) => void

interface Toast { id: string; text: string; tone: 'ok' | 'warn' | 'danger' }
type AskState = { message: string; resolve: (v: boolean) => void } | null

interface Ctx {
  state: AppState
  ready: boolean
  update: Updater
  setState: (s: AppState) => void
  flushLocalChanges: () => Promise<void>
  replaceAll: (s: AppState) => Promise<void>
  resetAll: () => Promise<void>
  t: (key: TKey, vars?: Record<string, string | number>) => string
  lang: Lang
  dir: 'rtl' | 'ltr'
  setLang: (l: Lang) => void
  setTheme: (t: Theme) => void
  money: (n: number, compact?: boolean) => string
  catName: (id?: string) => string
  toasts: Toast[]
  notify: (text: string, tone?: Toast['tone']) => void
  ask: (message: string) => Promise<boolean>
  askState: AskState
  answerAsk: (v: boolean) => void
}

const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateRaw] = useState<AppState>(() => defaultState())
  const [ready, setReady] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [askState, setAskState] = useState<AskState>(null)
  const persister = useRef(createPersister({ id: 'local', online: false, push: saveState, pull: async () => null, status: async () => ({ pending: 0 }) }))

  useEffect(() => {
    let cancelled = false
    loadState<AppState>().then((loaded) => {
      if (cancelled) return
      if (loaded && loaded.version === 1) {
        const merged: AppState = { ...defaultState(), ...loaded, settings: { ...defaultSettings(), ...loaded.settings } }
        // widgets added in a later version show up without losing the user's arrangement
        const widgets = merged.settings.dashboard?.widgets ?? []
        const have = new Set(widgets.map(w => w.id))
        const missing = DEFAULT_WIDGETS.filter(id => !have.has(id))
        if (missing.length) {
          let order = widgets.reduce((m, w) => Math.max(m, w.order), -1) + 1
          merged.settings.dashboard = {
            ...merged.settings.dashboard,
            widgets: [...widgets, ...missing.map(id => ({ id, visible: true, order: order++, size: 'half' as const }))],
          }
        }
        setStateRaw(merged)
      }
      setReady(true)
    })
    return () => { cancelled = true }
  }, [])

  const setState = useCallback((next: AppState) => {
    setStateRaw(next)
    persister.current.save(next)
  }, [])

  const update = useCallback<Updater>((recipe) => {
    setStateRaw((prev) => {
      const draft: AppState = typeof structuredClone === 'function' ? structuredClone(prev) : JSON.parse(JSON.stringify(prev))
      recipe(draft)
      draft.meta.updatedAt = new Date().toISOString()
      persister.current.save(draft)
      return draft
    })
  }, [])

  const lang = state.settings.lang
  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
    root.classList.toggle('dark', state.settings.theme === 'dark')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#0D1117' : '#F6F8FA')
  }, [lang, dir, state.settings.theme])

  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang])
  const money = useCallback((n: number, compact = false) => fmtMoney(n, lang, state.settings.currency, compact), [lang, state.settings.currency])
  const catName = useCallback((id?: string) => {
    if (!id) return ''
    const c = state.categories.find(x => x.id === id)
    if (!c) return ''
    return lang === 'ar' ? c.nameAr : c.nameEn
  }, [state.categories, lang])

  const notify = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = uid()
    setToasts(list => [...list, { id, text, tone }])
    window.setTimeout(() => setToasts(list => list.filter(x => x.id !== id)), 3200)
  }, [])

  const ask = useCallback((message: string) => new Promise<boolean>((resolve) => {
    setAskState({ message, resolve })
  }), [])

  const answerAsk = useCallback((v: boolean) => {
    setAskState((cur) => { cur?.resolve(v); return null })
  }, [])

  const setLang = useCallback((l: Lang) => update(d => { d.settings.lang = l }), [update])
  const setTheme = useCallback((th: Theme) => update(d => { d.settings.theme = th }), [update])

  const replaceAll = useCallback(async (s: AppState) => {
    setStateRaw(s)
    await persister.current.flushNow()
    persister.current.save(s)
    await persister.current.flushNow()
  }, [])

  const resetAll = useCallback(async () => {
    await clearState()
    const fresh = defaultState()
    fresh.settings = { ...state.settings, onboarded: true }
    setStateRaw(fresh)
    persister.current.save(fresh)
  }, [state.settings])

  const flushLocalChanges = useCallback(() => persister.current.flushNow(), [])
  const value = useMemo<Ctx>(() => ({
    state, ready, update, setState, flushLocalChanges, replaceAll, resetAll, t, lang, dir, setLang, setTheme, money, catName,
    toasts, notify, ask, askState, answerAsk,
  }), [state, ready, update, setState, flushLocalChanges, replaceAll, resetAll, t, lang, dir, setLang, setTheme, money, catName, toasts, notify, ask, askState, answerAsk])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp(): Ctx {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export function useToday(): string {
  const [today, setToday] = useState(todayISO())
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayISO()), 60000)
    return () => window.clearInterval(id)
  }, [])
  return today
}

export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

export function newId(): ID { return uid() }
