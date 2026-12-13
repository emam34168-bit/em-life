import type {
  AppState, Bill, Client, FootballMatch, Goal, Habit, Project, Task, TemplateExercise, Transaction,
  WorkoutSession, WorkoutTemplate,
} from '../types'
import { addDays, addMonths, monthKey, todayISO, uid, endOfMonth, weekday } from './dates'
import { DEFAULT_CATEGORIES } from '../store'

/** Deterministic pseudo-random so the demo set looks the same every time. */
function rng(seed: number) {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }
}

const pick = <T,>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length) % arr.length]

/**
 * Demo data for exploring the app. It is labelled as demo in Settings and can
 * be removed with one tap — it is never mixed into a user's own records
 * silently.
 */
export function buildDemoState(base: AppState): AppState {
  const r = rng(20261210)
  const now = new Date().toISOString()
  const today = todayISO()
  const month = monthKey(today)
  const s: AppState = JSON.parse(JSON.stringify(base))

  const cash = { id: uid(), name: 'Cash', type: 'cash' as const, openingBalance: 9000, color: '#3DF0A5', createdAt: now }
  const bank = { id: uid(), name: 'CIB', type: 'bank' as const, openingBalance: 24500, color: '#38BDF8', createdAt: now }
  const insta = { id: uid(), name: 'InstaPay', type: 'instapay' as const, openingBalance: 6400, color: '#A78BFA', createdAt: now }
  const wallet = { id: uid(), name: 'Vodafone Cash', type: 'wallet' as const, openingBalance: 2600, color: '#F43F5E', createdAt: now }
  s.accounts = [cash, bank, insta, wallet]

  const tx: Transaction[] = []
  const add = (t: Omit<Transaction, 'id' | 'createdAt'>) => tx.push({ ...t, id: uid(), createdAt: now })

  // three months of history
  for (let back = 2; back >= 0; back--) {
    const m = monthKey(addMonths(today + 'T00:00:00', -back))
    const isCurrent = m === month
    const daysInM = Number(endOfMonth(m + '-01').slice(8, 10))
    const lastDay = isCurrent ? Number(today.slice(8, 10)) : daysInM

    add({ type: 'income', amount: 18000, date: `${m}-01`, accountId: bank.id, categoryId: 'c-salary', note: 'Monthly salary' })
    add({ type: 'expense', amount: 6000, date: `${m}-03`, accountId: bank.id, categoryId: 'c-rent', note: 'Apartment rent' })
    add({ type: 'expense', amount: 1150, date: `${m}-05`, accountId: bank.id, categoryId: 'c-subs', note: 'Adobe Creative Cloud' })
    add({ type: 'expense', amount: 700, date: `${m}-06`, accountId: bank.id, categoryId: 'c-subs', note: 'ChatGPT Plus' })
    add({ type: 'expense', amount: 900, date: `${m}-07`, accountId: cash.id, categoryId: 'c-gym', note: 'Gym membership' })
    add({ type: 'expense', amount: 350, date: `${m}-08`, accountId: wallet.id, categoryId: 'c-internet', note: 'Home internet' })
    add({ type: 'expense', amount: 250, date: `${m}-08`, accountId: wallet.id, categoryId: 'c-internet', note: 'Mobile line' })

    add({ type: 'transfer', amount: 7000, date: `${m}-02`, accountId: bank.id, toAccountId: cash.id, note: 'Cash top-up' })
    add({ type: 'transfer', amount: 1200, date: `${m}-02`, accountId: bank.id, toAccountId: wallet.id, note: 'Wallet top-up' })
    if (back === 1) add({ type: 'income', amount: 12500, date: `${m}-18`, accountId: insta.id, categoryId: 'c-freelance', note: 'Brand identity — Lumen Studio' })
    if (back === 0) add({ type: 'income', amount: 8000, date: `${m}-0${Math.min(9, lastDay)}`, accountId: insta.id, categoryId: 'c-freelance', note: 'Social campaign — Cairo Bites' })

    for (let d = 1; d <= lastDay; d++) {
      const date = `${m}-${String(d).padStart(2, '0')}`
      if (r() > 0.72) add({ type: 'expense', amount: Math.round(90 + r() * 260), date, accountId: cash.id, categoryId: 'c-food', note: pick(r, ['Lunch', 'Coffee run', 'Groceries', 'Dinner with friends']) })
      if (r() > 0.82) add({ type: 'expense', amount: Math.round(60 + r() * 140), date, accountId: cash.id, categoryId: 'c-transport', note: pick(r, ['Uber', 'Metro card', 'Fuel']) })
      if (r() > 0.9) add({ type: 'expense', amount: Math.round(300 + r() * 1200), date, accountId: bank.id, categoryId: 'c-shopping', note: pick(r, ['Clothes', 'Home supplies', 'Design books']) })
      if (r() > 0.93) add({ type: 'expense', amount: Math.round(150 + r() * 500), date, accountId: insta.id, categoryId: 'c-family', note: 'Family' })
      if (r() > 0.95) add({ type: 'expense', amount: Math.round(100 + r() * 300), date, accountId: bank.id, categoryId: 'c-health', note: 'Pharmacy' })
    }
  }
  // a transfer, so the "never counted as income" rule is visible
  add({ type: 'transfer', amount: 4000, date: `${month}-04`, accountId: bank.id, toAccountId: insta.id, note: 'Top up InstaPay' })
  s.transactions = tx

  s.budgets = [
    { id: uid(), month, categoryId: null, amount: 16000 },
    { id: uid(), month, categoryId: 'c-food', amount: 4500 },
    { id: uid(), month, categoryId: 'c-transport', amount: 1500 },
    { id: uid(), month, categoryId: 'c-shopping', amount: 2500 },
    { id: uid(), month, categoryId: 'c-family', amount: 1500 },
    { id: uid(), month, categoryId: 'c-fun', amount: 1000 },
  ]

  s.savings = [
    { id: uid(), name: 'Emergency fund', target: 60000, saved: 21500, accountId: bank.id, kind: 'emergency' },
    { id: uid(), name: 'New MacBook', target: 90000, saved: 18000, accountId: bank.id, kind: 'goal' },
    { id: uid(), name: 'Maadi apartment deposit', target: 250000, saved: 42000, accountId: bank.id, kind: 'goal' },
  ]

  const clients: Client[] = [
    { id: uid(), name: 'Lumen Studio', company: 'Lumen Studio', email: 'hello@lumen.studio', phone: '+20 100 000 1111', notes: 'Brand identity retainer', createdAt: now },
    { id: uid(), name: 'Cairo Bites', company: 'Cairo Bites', email: 'marketing@cairobites.co', phone: '+20 100 000 2222', notes: 'F&B social media', createdAt: now },
    { id: uid(), name: 'Nile Fitness', company: 'Nile Fitness', email: 'hi@nilefitness.com', phone: '', notes: 'Gym chain — campaign work', createdAt: now },
  ]
  s.clients = clients

  const projects: Project[] = [
    {
      id: uid(), name: 'Lumen Studio — full identity', clientId: clients[0].id, type: 'freelance', status: 'client',
      brief: 'Logo, type system, colour, stationery and a 12-page brand guide for a photography studio.',
      deadline: addDays(today, 6), price: 18000, revisions: 1,
      deliverables: [
        { id: uid(), title: 'Logo suite', done: true },
        { id: uid(), title: 'Colour & type system', done: true },
        { id: uid(), title: 'Stationery mockups', done: true },
        { id: uid(), title: 'Brand guide PDF', done: false },
      ],
      links: [
        { id: uid(), label: 'Behance reference', url: 'https://www.behance.net' },
        { id: uid(), label: 'Source files', url: 'https://drive.google.com' },
      ],
      hours: [
        { id: uid(), date: addDays(today, -9), minutes: 240 },
        { id: uid(), date: addDays(today, -6), minutes: 300 },
        { id: uid(), date: addDays(today, -3), minutes: 180 },
      ],
      payments: [
        { id: uid(), amount: 9000, date: addDays(today, -12), note: '50% deposit' },
        { id: uid(), amount: 4500, date: addDays(today, -3), note: 'Second instalment' },
      ],
      createdAt: now,
    },
    {
      id: uid(), name: 'Cairo Bites — Ramadan campaign', clientId: clients[1].id, type: 'freelance', status: 'progress',
      brief: '20 social posts, 4 stories per week and a menu refresh for Ramadan.',
      deadline: addDays(today, 12), price: 12000, revisions: 0,
      deliverables: [
        { id: uid(), title: 'Post templates', done: true },
        { id: uid(), title: 'Ramadan key visual', done: false },
        { id: uid(), title: 'Menu redesign', done: false },
      ],
      links: [{ id: uid(), label: 'Pinterest board', url: 'https://www.pinterest.com' }],
      hours: [{ id: uid(), date: addDays(today, -2), minutes: 210 }],
      payments: [{ id: uid(), amount: 6000, date: addDays(today, -2), note: 'Advance' }],
      createdAt: now,
    },
    {
      id: uid(), name: 'Nile Fitness — gym launch ads', clientId: clients[2].id, type: 'freelance', status: 'delivered',
      brief: 'Launch campaign: 6 static ads, 2 motion cutdowns, landing page banners.',
      deadline: addDays(today, -8), price: 9500, revisions: 2,
      deliverables: [
        { id: uid(), title: '6 static ads', done: true },
        { id: uid(), title: '2 motion cutdowns', done: true },
        { id: uid(), title: 'Banner set', done: true },
      ],
      links: [],
      hours: [
        { id: uid(), date: addDays(today, -18), minutes: 180 },
        { id: uid(), date: addDays(today, -15), minutes: 240 },
      ],
      payments: [{ id: uid(), amount: 4000, date: addDays(today, -20), note: 'Advance' }],
      createdAt: now,
    },
    {
      id: uid(), name: 'Northwind Studio — weekly social designs', clientId: undefined, type: 'fulltime', status: 'progress',
      brief: 'Ongoing social media designs for the agency roster.',
      deadline: addDays(today, 3), price: 0, revisions: 0, deliverables: [], links: [], hours: [], payments: [], createdAt: now,
    },
  ]
  s.projects = projects

  const tasks: Task[] = []
  const T = (t: Partial<Task> & { title: string }) => tasks.push({
    id: uid(), category: 'personal', priority: 'medium', status: 'todo',
    subtasks: [], recurring: 'none', order: tasks.length, createdAt: now, ...t,
  } as Task)
  T({ title: 'Send brand guide to Lumen Studio', category: 'freelance', priority: 'high', due: today, projectId: projects[0].id, subtasks: [{ id: uid(), title: 'Export PDF', done: true }, { id: uid(), title: 'Upload to Drive', done: false }] })
  T({ title: 'Ramadan key visual — first draft', category: 'freelance', priority: 'high', due: today, status: 'doing', projectId: projects[1].id })
  T({ title: 'Weekly social batch for Northwind', category: 'work', priority: 'medium', due: today, status: 'doing' })
  T({ title: 'Renew Adobe subscription', category: 'personal', priority: 'low', due: today })
  T({ title: 'Review Nile Fitness ad feedback', category: 'freelance', priority: 'medium', due: addDays(today, -2) })
  T({ title: 'Prepare invoice for Lumen Studio', category: 'freelance', priority: 'high', due: addDays(today, 2) })
  T({ title: 'Update Behance portfolio with Lumen case', category: 'freelance', priority: 'medium', due: addDays(today, 5), recurring: 'monthly' })
  T({ title: 'Gym — legs day', category: 'personal', priority: 'medium', due: addDays(today, 1), recurring: 'weekly' })
  T({ title: 'Book dentist appointment', category: 'personal', priority: 'low', due: addDays(today, 7) })
  T({ title: 'Read 20 pages of Refactoring UI', category: 'personal', priority: 'low', due: addDays(today, 3), recurring: 'daily' })
  T({ title: 'Sort apartment mortgage documents', category: 'personal', priority: 'high', due: addDays(today, 9), subtasks: [{ id: uid(), title: 'Collect payslips', done: false }, { id: uid(), title: 'Bank meeting', done: false }] })
  T({ title: 'Call Vodafone about the line', category: 'personal', priority: 'low', status: 'done', due: addDays(today, -1), completedAt: addDays(today, -1) + 'T10:20:00.000Z' })
  T({ title: 'Send Northwind weekly report', category: 'work', priority: 'medium', status: 'done', due: addDays(today, -1), completedAt: addDays(today, -1) + 'T15:00:00.000Z' })
  T({ title: 'Buy ink for printer', category: 'personal', priority: 'low', status: 'done', due: today, completedAt: today + 'T09:10:00.000Z' })
  s.tasks = tasks

  const bills: Bill[] = [
    { id: uid(), name: 'Electricity', kind: 'electricity', amount: 480, dueDate: addDays(today, 4), recurrence: 'monthly', active: true, history: [], createdAt: now },
    { id: uid(), name: 'Home internet', kind: 'internet', amount: 350, dueDate: addDays(today, 1), recurrence: 'monthly', active: true, history: [{ id: uid(), date: addDays(today, -29), amount: 350 }], createdAt: now },
    { id: uid(), name: 'Mobile — Vodafone', kind: 'mobile', amount: 250, dueDate: addDays(today, 9), recurrence: 'monthly', active: true, history: [], createdAt: now },
    { id: uid(), name: 'Adobe Creative Cloud', kind: 'subscription', amount: 1150, dueDate: addDays(today, 6), recurrence: 'monthly', active: true, history: [{ id: uid(), date: addDays(today, -24), amount: 1150 }], createdAt: now },
    { id: uid(), name: 'ChatGPT Plus', kind: 'subscription', amount: 700, dueDate: addDays(today, 12), recurrence: 'monthly', active: true, history: [], createdAt: now },
    { id: uid(), name: 'Apartment rent', kind: 'rent', amount: 6000, dueDate: addDays(today, 21), recurrence: 'monthly', active: true, history: [{ id: uid(), date: addDays(today, -9), amount: 6000 }], createdAt: now },
    { id: uid(), name: 'Water', kind: 'water', amount: 120, dueDate: addDays(today, 16), recurrence: 'monthly', active: true, history: [], createdAt: now },
    { id: uid(), name: 'Gym membership', kind: 'subscription', amount: 900, dueDate: addDays(today, 26), recurrence: 'monthly', active: true, history: [], createdAt: now },
  ]
  s.bills = bills

  // attendance for the last 12 working days
  const att: AppState['attendance'] = []
  let cursor = today
  for (let i = 0; i < 16; i++) {
    const wd = weekday(cursor)
    const isWork = [0, 1, 2, 3, 4].includes(wd)
    if (isWork && cursor < today) {
      const late = r() > 0.75 ? Math.round(5 + r() * 25) : 0
      const outLate = r() > 0.8 ? Math.round(10 + r() * 50) : 0
      const inH = 9 + Math.floor(late / 60)
      const inM = (late % 60)
      const outH = 17 + Math.floor(outLate / 60)
      const outM = outLate % 60
      att.push({
        id: uid(), date: cursor, type: 'office',
        checkIn: `${String(inH).padStart(2, '0')}:${String(inM).padStart(2, '0')}`,
        checkOut: `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`,
      })
    }
    if (isWork && cursor === today) {
      att.push({ id: uid(), date: cursor, type: 'office', checkIn: '09:04' })
    }
    cursor = addDays(cursor, -1)
  }
  s.attendance = att

  s.leaves = [
    { id: uid(), type: 'annual', from: addDays(today, -45), to: addDays(today, -43), days: 3, note: 'Family trip', createdAt: now },
    { id: uid(), type: 'sick', from: addDays(today, -20), to: addDays(today, -20), days: 1, note: 'Flu', createdAt: now },
    { id: uid(), type: 'annual', from: addDays(today, -8), to: addDays(today, -8), days: 1, note: 'Personal day', createdAt: now },
  ]

  // prayer log for the last 10 days
  const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
  for (let i = 0; i < 10; i++) {
    const date = addDays(today, -i)
    const log: Record<string, boolean> = {}
    for (const p of prayers) log[p] = r() > (p === 'fajr' ? 0.35 : 0.12)
    s.prayerLog[date] = log as AppState['prayerLog'][string]
  }

  const habits: Habit[] = [
    { id: uid(), title: 'Water — 8 glasses', icon: 'droplets', target: 8, unit: 'glasses', color: '#38BDF8', days: {}, createdAt: now },
    { id: uid(), title: 'Read 20 pages', icon: 'book-open', target: 20, unit: 'pages', color: '#A78BFA', days: {}, createdAt: now },
    { id: uid(), title: 'Gym', icon: 'dumbbell', target: 1, unit: 'session', color: '#22C55E', days: {}, auto: 'gym', createdAt: now },
    { id: uid(), title: 'Football', icon: 'activity', target: 1, unit: 'match', color: '#FB923C', days: {}, auto: 'football', createdAt: now },
    { id: uid(), title: 'Quran — 5 pages', icon: 'book', target: 5, unit: 'pages', color: '#3DF0A5', days: {}, createdAt: now },
    { id: uid(), title: 'Sleep before 12', icon: 'moon', target: 1, unit: 'night', color: '#818CF8', days: {}, createdAt: now },
  ]
  for (const h of habits) {
    if (h.auto) continue // these are filled from the logged sessions and matches
    for (let i = 1; i < 30; i++) {
      const date = addDays(today, -i)
      if (r() < 0.75) h.days[date] = h.target
    }
  }
  habits.find(h => h.title.startsWith('Water'))!.days[today] = 5
  habits.find(h => h.title.startsWith('Read'))!.days[today] = 12
  habits.find(h => h.title.startsWith('Quran'))!.days[today] = 5
  s.habits = habits


  /* ---------- fitness ---------- */
  const tplExercises = (rows: [string, number, number, number][]): TemplateExercise[] =>
    rows.map(([name, sets, reps, weight]) => ({ id: uid(), name, sets, reps, weight }))

  const templates: WorkoutTemplate[] = [
    {
      id: uid(), name: 'Push day', createdAt: now,
      exercises: tplExercises([
        ['Bench press', 4, 8, 60],
        ['Incline dumbbell press', 3, 10, 22],
        ['Overhead press', 3, 8, 35],
        ['Lateral raise', 3, 15, 8],
        ['Triceps rope pushdown', 3, 12, 25],
      ]),
    },
    {
      id: uid(), name: 'Pull day', createdAt: now,
      exercises: tplExercises([
        ['Deadlift', 3, 5, 100],
        ['Pull-ups', 4, 8, 0],
        ['Barbell row', 3, 10, 50],
        ['Face pull', 3, 15, 20],
        ['Biceps curl', 3, 12, 14],
      ]),
    },
    {
      id: uid(), name: 'Legs day', createdAt: now,
      exercises: tplExercises([
        ['Squat', 4, 6, 80],
        ['Romanian deadlift', 3, 10, 60],
        ['Leg press', 3, 12, 120],
        ['Leg curl', 3, 12, 35],
        ['Calf raise', 4, 15, 40],
      ]),
    },
  ]
  s.templates = templates

  // sessions on the plan days (Sat push, Mon pull, Wed legs) for the last three weeks
  const planFor: Record<number, string> = { 6: 'Push day', 1: 'Pull day', 3: 'Legs day' }
  const workouts: WorkoutSession[] = []
  for (let back = 20; back >= 0; back--) {
    const date = addDays(today, -back)
    const label = planFor[weekday(date)]
    if (!label) continue
    const tpl = templates.find(x => x.name === label)!
    const bump = Math.floor((20 - back) / 7) * 2.5 // small weekly progression
    workouts.push({
      id: uid(), date, start: '19:30', minutes: 65 + Math.round(r() * 15),
      name: label, templateId: tpl.id, createdAt: now,
      exercises: tpl.exercises.map(e => ({
        id: uid(), name: e.name,
        sets: Array.from({ length: e.sets }, () => ({
          reps: e.reps,
          weight: e.weight > 0 ? Math.round((e.weight + bump) * 2) / 2 : 0,
        })),
      })),
      notes: back === 0 ? 'Felt strong on the top sets.' : undefined,
    })
  }
  s.workouts = workouts

  // his regular Thursday evening game
  const matches: FootballMatch[] = []
  // most recent Thursday that has already happened, then three weeks back
  const lastThursday = addDays(today, -(((weekday(today) - 4 + 7) % 7) || 7))
  for (let i = 0; i < 4; i++) {
    const date = addDays(lastThursday, -7 * i)
    matches.push({
      id: uid(), date, time: '19:00', location: 'Local pitch', minutes: 90,
      playedWith: 'Neighbours', goals: Math.floor(r() * 3), assists: Math.floor(r() * 2),
      createdAt: now,
    })
  }
  s.matches = matches

  for (const h of habits) {
    if (h.auto === 'gym') for (const w of workouts) h.days[w.date] = h.target
    if (h.auto === 'football') for (const m of matches) h.days[m.date] = h.target
  }

  const goals: Goal[] = [
    { id: uid(), title: 'Emergency fund — 6 months', category: 'financial', target: 60000, current: 21500, unit: 'EGP', deadline: addDays(today, 240), createdAt: now },
    { id: uid(), title: 'Land 3 retainer clients', category: 'career', target: 3, current: 1, unit: 'clients', deadline: addDays(today, 120), createdAt: now },
    { id: uid(), title: 'Finish advanced typography course', category: 'learning', target: 24, current: 9, unit: 'lessons', deadline: addDays(today, 60), createdAt: now },
    { id: uid(), title: 'Train 4x a week', category: 'fitness', target: 16, current: 11, unit: 'sessions', deadline: addDays(today, 20), createdAt: now },
    { id: uid(), title: 'Complete Quran khatma', category: 'religious', target: 604, current: 187, unit: 'pages', deadline: addDays(today, 300), createdAt: now },
  ]
  s.goals = goals

  s.events = [
    { id: uid(), title: 'Lumen Studio — brand guide review call', date: addDays(today, 1), start: '11:00', end: '11:45', kind: 'meeting', notes: 'Google Meet' },
    { id: uid(), title: 'Dentist', date: addDays(today, 4), start: '18:30', kind: 'personal' },
    { id: uid(), title: 'Cairo Bites shoot', date: addDays(today, 8), start: '10:00', end: '14:00', kind: 'meeting' },
  ]

  s.quran.log[today] = 5
  s.quran.log[addDays(today, -1)] = 6
  s.quran.bookmarks = [{ id: uid(), surah: 'Al-Kahf', ayah: '1', note: 'Friday reading' }]
  s.focus = [{ date: today, sessions: 2, minutes: 50 }]
  s.tasbeeh = { count: 0, target: 33, total: 1240 }
  s.duas.favorites = ['dua-rizq']

  s.settings = {
    ...s.settings,
    name: 'Demo User',
    monthlyBudget: 16000,
    work: { ...s.settings.work, companyName: 'Northwind Studio', salary: 18000, annualLeave: 21 },
    fitness: {
      weeklyTarget: 4,
      weeklyPlan: { 6: 'Push', 1: 'Pull', 3: 'Legs', 4: 'Football' },
      football: { weekday: 4, time: '19:00', location: 'Local pitch', playedWith: 'Neighbours' },
    },
  }
  return s
}
