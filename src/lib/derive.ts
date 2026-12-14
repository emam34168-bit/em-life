import type {
  AppState, Bill, Goal, Habit, ISODate, PrayerName, Project, Task, Transaction,
} from '../types'
import { addDays, diffDays, endOfMonth, hhmmToMinutes, monthKey, startOfMonth, startOfWeek, todayISO, weekday, parseISO } from './dates'
import { FARD_ORDER, nextPrayer, prayerTimes, type PrayerTimes } from './prayer'
import { egyptHolidays, hijriOf, occasionsBetween } from './hijri'

/* ---------------- money ---------------- */
export function accountBalance(state: AppState, accountId: string): number {
  const acc = state.accounts.find(a => a.id === accountId)
  if (!acc) return 0
  let bal = acc.openingBalance
  for (const t of state.transactions) {
    if (t.type === 'income' && t.accountId === accountId) bal += t.amount
    else if (t.type === 'expense' && t.accountId === accountId) bal -= t.amount
    else if (t.type === 'transfer') {
      if (t.accountId === accountId) bal -= t.amount
      if (t.toAccountId === accountId) bal += t.amount
    }
  }
  return bal
}

export const totalBalance = (state: AppState) =>
  state.accounts.filter(a => !a.archived).reduce((sum, a) => sum + accountBalance(state, a.id), 0)

export const inMonth = (t: Transaction, month: string) => t.date.slice(0, 7) === month

export function monthTotals(state: AppState, month: string) {
  let income = 0, expense = 0
  for (const t of state.transactions) {
    if (!inMonth(t, month)) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export function spentByCategory(state: AppState, month: string) {
  const map = new Map<string, number>()
  for (const t of state.transactions) {
    if (t.type !== 'expense' || !inMonth(t, month)) continue
    const key = t.categoryId || 'c-other'
    map.set(key, (map.get(key) || 0) + t.amount)
  }
  return [...map.entries()]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function budgetOf(state: AppState, month: string, categoryId: string | null) {
  const exact = state.budgets.find(b => b.month === month && b.categoryId === categoryId)
  if (exact) return exact.amount
  const prev = state.budgets
    .filter(b => b.month < month && b.categoryId === categoryId)
    .sort((a, b) => (a.month < b.month ? 1 : -1))[0]
  if (prev) return prev.amount
  return categoryId === null ? state.settings.monthlyBudget : 0
}

export function budgetStatus(state: AppState, month: string) {
  const budget = budgetOf(state, month, null)
  const { expense } = monthTotals(state, month)
  const remaining = budget - expense
  const pct = budget > 0 ? (expense / budget) * 100 : 0
  return { budget, spent: expense, remaining, pct }
}

export function lastMonths(month: string, count: number): string[] {
  const out: string[] = []
  let cur = startOfMonth(month + '-01')
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Number(cur.slice(0, 4)), Number(cur.slice(5, 7)) - 1 - i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

export function monthlySeries(state: AppState, months: number, month = monthKey(todayISO())) {
  return lastMonths(month, months).map((m) => {
    const { income, expense } = monthTotals(state, m)
    return { month: m, income, expense }
  })
}

export function dailySpendSeries(state: AppState, month: string) {
  const [y, mo] = month.split('-').map(Number)
  const days = new Date(y, mo, 0).getDate()
  const out = Array.from({ length: days }, (_, i) => ({ day: i + 1, amount: 0 }))
  for (const t of state.transactions) {
    if (t.type !== 'expense' || !inMonth(t, month)) continue
    const d = Number(t.date.slice(8, 10))
    if (out[d - 1]) out[d - 1].amount += t.amount
  }
  return out
}

export function dailyAllowance(state: AppState, today = todayISO()) {
  const month = monthKey(today)
  const { budget, spent } = budgetStatus(state, month)
  const remaining = budget - spent
  const daysLeft = Math.max(1, diffDays(endOfMonth(today), today) + 1)
  return { perDay: Math.max(0, remaining / daysLeft), remaining, daysLeft }
}

/* ---------------- bills ---------------- */
export function billStatus(bill: Bill, today = todayISO()) {
  const days = diffDays(bill.dueDate, today)
  const due = days <= 0
  return { days, due, soon: days >= 0 && days <= 7 }
}

export function upcomingBills(state: AppState, days = 14, today = todayISO()) {
  return state.bills
    .filter(b => b.active && diffDays(b.dueDate, today) <= days)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
}

export function monthlyBillsTotal(state: AppState) {
  return state.bills.filter(b => b.active).reduce((sum, b) => {
    if (b.recurrence === 'monthly') return sum + b.amount
    if (b.recurrence === 'yearly') return sum + b.amount / 12
    return sum
  }, 0)
}

export function yearlyBillsTotal(state: AppState) {
  return state.bills.filter(b => b.active).reduce((sum, b) => {
    if (b.recurrence === 'monthly') return sum + b.amount * 12
    if (b.recurrence === 'yearly') return sum + b.amount
    return sum + b.amount
  }, 0)
}

/* ---------------- attendance & leave ---------------- */
export function leaveStats(state: AppState, today = todayISO()) {
  const year = today.slice(0, 4)
  const allowance = state.settings.work.annualLeave
  const used = state.leaves
    .filter(l => l.type === 'annual' && l.from.slice(0, 4) === year)
    .reduce((s, l) => s + l.days, 0)
  const pending = 0
  return { allowance, used, remaining: allowance - used - pending, pending }
}

export interface DayStat {
  date: ISODate
  isWorkday: boolean
  holiday?: string
  checkIn?: string
  checkOut?: string
  minutes: number
  lateMinutes: number
  earlyMinutes: number
  overtimeMinutes: number
  leaveType?: string
}

export function attendanceStats(state: AppState, month: string, today = todayISO()) {
  const w = state.settings.work
  const [y, m] = month.split('-').map(Number)
  const total = new Date(y, m, 0).getDate()
  const holidays = egyptHolidays(y)
  const days: DayStat[] = []
  for (let d = 1; d <= total; d++) {
    const date = `${month}-${String(d).padStart(2, '0')}`
    if (date > today) break
    const wd = weekday(date)
    const holiday = holidays.find(h => h.date === date)
    const isWorkday = w.days.includes(wd) && !holiday
    const rec = state.attendance.find(a => a.date === date)
    const leave = state.leaves.find(l => date >= l.from && date <= l.to)
    let minutes = 0, late = 0, early = 0, overtime = 0
    if (rec?.checkIn && rec?.checkOut) {
      minutes = Math.max(0, hhmmToMinutes(rec.checkOut) - hhmmToMinutes(rec.checkIn))
      const lateRaw = hhmmToMinutes(rec.checkIn) - hhmmToMinutes(w.start) - w.graceMinutes
      late = Math.max(0, lateRaw)
      const earlyRaw = hhmmToMinutes(w.end) - hhmmToMinutes(rec.checkOut)
      early = Math.max(0, earlyRaw)
      const required = w.dailyHours * 60
      overtime = Math.max(0, minutes - required)
    }
    days.push({
      date, isWorkday, holiday: holiday ? holiday.nameEn : undefined,
      checkIn: rec?.checkIn, checkOut: rec?.checkOut,
      minutes, lateMinutes: late, earlyMinutes: early, overtimeMinutes: overtime,
      leaveType: leave?.type,
    })
  }
  const workdays = days.filter(d => d.isWorkday)
  const present = workdays.filter(d => d.checkIn)
  const totalLate = days.reduce((s, d) => s + d.lateMinutes, 0)
  const totalOvertime = days.reduce((s, d) => s + d.overtimeMinutes, 0)
  const unpaidDays = days.filter(d => d.leaveType === 'unpaid').length
  const workingDaysInMonth = new Array(total).fill(0).map((_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
    .filter(date => w.days.includes(weekday(date)) && !holidays.some(h => h.date === date)).length
  const dailyRate = workingDaysInMonth > 0 ? w.salary / workingDaysInMonth : 0
  const hourlyRate = w.dailyHours > 0 ? dailyRate / w.dailyHours : 0
  const deduction = (totalLate / 60) * hourlyRate + unpaidDays * dailyRate
  return {
    days, workdays, present: present.length, absent: Math.max(0, workdays.length - present.length - unpaidDays),
    lateCount: days.filter(d => d.lateMinutes > 0).length,
    totalLate, totalOvertime,
    totalMinutes: days.reduce((s, d) => s + d.minutes, 0),
    dailyRate, hourlyRate, deduction, unpaidDays, workingDaysInMonth, holidays,
  }
}

/* ---------------- work ---------------- */
export const ACTIVE_STATUSES = ['brief', 'research', 'progress', 'internal', 'client', 'revisions', 'approved', 'delivered'] as const
export const isActiveProject = (p: Project) => !p.archived && p.status !== 'paid'

export const projectPaid = (p: Project) => p.payments.reduce((s, x) => s + x.amount, 0)
export const projectOutstanding = (p: Project) => Math.max(0, p.price - projectPaid(p))
export const projectHours = (p: Project) => p.hours.reduce((s, h) => s + h.minutes, 0) / 60

export function freelanceRevenue(state: AppState, month: string) {
  return state.projects
    .flatMap(p => p.payments.map(pay => ({ ...pay, project: p })))
    .filter(pay => pay.date.slice(0, 7) === month)
    .reduce((s, pay) => s + pay.amount, 0)
}

export const outstandingTotal = (state: AppState) =>
  state.projects.filter(p => !p.archived).reduce((s, p) => s + projectOutstanding(p), 0)

/* ---------------- tasks ---------------- */
export function taskBuckets(state: AppState, today = todayISO()) {
  const open = state.tasks.filter(t => !t.archivedAt && t.status !== 'done')
  return {
    today: open.filter(t => t.due === today),
    overdue: open.filter(t => t.due && t.due < today),
    upcoming: open.filter(t => t.due && t.due > today).sort((a, b) => (a.due! < b.due! ? -1 : 1)),
    noDate: open.filter(t => !t.due),
    done: state.tasks.filter(t => !t.archivedAt && t.status === 'done'),
  }
}

export const taskProgress = (t: Task) =>
  t.subtasks.length ? t.subtasks.filter(s => s.done).length / t.subtasks.length : (t.status === 'done' ? 1 : 0)

export function productivityScore(state: AppState, today = todayISO()) {
  const doneToday = state.tasks.filter(t => !t.archivedAt && t.completedAt?.slice(0, 10) === today).length
  const dueToday = state.tasks.filter(t => !t.archivedAt && t.due === today).length
  const taskDenom = Math.max(1, doneToday + state.tasks.filter(t => !t.archivedAt && t.due === today && t.status !== 'done').length)
  const tasksScore = Math.min(1, doneToday / taskDenom)
  const habitDenom = Math.max(1, state.habits.length)
  const habitScore = Math.min(1, state.habits.filter(h => (h.days[today] || 0) > 0).length / habitDenom)
  const focusToday = state.focus.find(f => f.date === today)?.minutes || 0
  const focusScore = Math.min(1, focusToday / 50)
  const score = Math.round(100 * (0.5 * tasksScore + 0.3 * habitScore + 0.2 * focusScore))
  return { score, tasksScore, habitScore, focusScore, doneToday, dueToday, focusToday }
}

/* ---------------- habits & goals ---------------- */
export function habitStreak(habit: Habit, today = todayISO()) {
  let streak = 0
  let cursor = today
  if ((habit.days[today] || 0) <= 0) cursor = addDays(today, -1)
  for (let i = 0; i < 400; i++) {
    if ((habit.days[cursor] || 0) > 0) { streak++; cursor = addDays(cursor, -1) } else break
  }
  return streak
}

export function habitBestStreak(habit: Habit) {
  const dates = Object.keys(habit.days).filter(d => (habit.days[d] || 0) > 0).sort()
  let best = 0, run = 0, prev = ''
  for (const d of dates) {
    run = prev && diffDays(d, prev) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export function habitWeek(habit: Habit, today = todayISO()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6)
    return { date, value: habit.days[date] || 0, done: (habit.days[date] || 0) >= habit.target }
  })
}

export const goalPct = (g: Goal) => (g.target > 0 ? Math.min(100, (g.current / g.target) * 100) : 0)

/* ---------------- prayer ---------------- */
export function prayerInfo(state: AppState, now = new Date(), date = todayISO()) {
  const times: PrayerTimes = prayerTimes(date, state.settings.prayer)
  const next = nextPrayer(times, now)
  const log = state.prayerLog[date] || {}
  const prayedCount = FARD_ORDER.filter(p => log[p]).length
  return { times, next, log, prayedCount }
}

export function prayerMonthStats(state: AppState, month: string, today = todayISO()) {
  const entries = Object.entries(state.prayerLog).filter(([d]) => d.slice(0, 7) === month && d <= today)
  const total = entries.length * 5
  const done = entries.reduce((s, [, log]) => s + FARD_ORDER.filter(p => log[p]).length, 0)
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0, days: entries.length }
}

/* ---------------- alerts ---------------- */
export interface Alert { id: string; kind: 'budget' | 'bill' | 'task' | 'leave' | 'payment'; title: string; body: string; tone: 'warn' | 'danger' | 'info' }

export function alerts(state: AppState, today = todayISO(), lang: 'en' | 'ar' = 'en'): Alert[] {
  const out: Alert[] = []
  const month = monthKey(today)
  const bs = budgetStatus(state, month)
  if (state.settings.budgetAlerts && bs.budget > 0) {
    const crossed = [100, 90, 75, 50].find(th => bs.pct >= th)
    if (crossed) {
      out.push({
        id: `budget-${crossed}`, kind: 'budget', tone: crossed >= 90 ? 'danger' : 'warn',
        title: lang === 'ar' ? `الميزانية ${Math.round(bs.pct)}%` : `Budget ${Math.round(bs.pct)}%`,
        body: lang === 'ar'
          ? `صرفت ${Math.round(bs.pct)}% من ميزانية الشهر. متبقي ${Math.round(bs.remaining)} جنيه.`
          : `You have used ${Math.round(bs.pct)}% of this month's budget. ${Math.round(bs.remaining)} EGP left.`,
      })
    }
  }
  for (const b of upcomingBills(state, 7, today)) {
    const days = diffDays(b.dueDate, today)
    out.push({
      id: `bill-${b.id}`, kind: 'bill', tone: days <= 1 ? 'danger' : 'warn',
      title: b.name,
      body: days <= 0
        ? (lang === 'ar' ? 'مستحقة اليوم' : 'Due today')
        : days === 1 ? (lang === 'ar' ? 'مستحقة غداً' : 'Due tomorrow')
        : (lang === 'ar' ? `باقي ${days} أيام` : `Due in ${days} days`),
    })
  }
  const overdue = state.tasks.filter(t => !t.archivedAt && t.status !== 'done' && t.due && t.due < today)
  if (overdue.length) {
    out.push({
      id: 'tasks-overdue', kind: 'task', tone: 'danger',
      title: lang === 'ar' ? `${overdue.length} مهام متأخرة` : `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`,
      body: lang === 'ar' ? 'راجع المهام المتأخرة' : 'Review what slipped',
    })
  }
  const unpaid = state.projects.filter(p => !p.archived && projectOutstanding(p) > 0 && p.status === 'delivered')
  if (unpaid.length) {
    out.push({
      id: 'payments-outstanding', kind: 'payment', tone: 'warn',
      title: lang === 'ar' ? 'مستحقات لدى العملاء' : 'Client payments outstanding',
      body: lang === 'ar' ? `${unpaid.length} مشروع مسلّم لم يُدفع` : `${unpaid.length} delivered project${unpaid.length > 1 ? 's' : ''} not paid yet`,
    })
  }
  const leave = leaveStats(state, today)
  if (leave.allowance > 0 && leave.remaining <= 3) {
    out.push({
      id: 'leave-low', kind: 'leave', tone: 'info',
      title: lang === 'ar' ? 'رصيد الإجازة منخفض' : 'Leave balance is low',
      body: lang === 'ar' ? `متبقي ${leave.remaining} يوم` : `${leave.remaining} days remaining`,
    })
  }
  return out
}

/* ---------------- fitness ---------------- */
export const GYM_COLOR = '#4ADE80'
export const FOOTBALL_COLOR = '#FB923C'

/** Saturday → Friday, the Egyptian week. */
export function weekRange(today = todayISO()) {
  const start = startOfWeek(today)
  return { start, end: addDays(start, 6) }
}

export function fitnessWeek(state: AppState, today = todayISO()) {
  const { start, end } = weekRange(today)
  const sessions = state.workouts.filter(w => w.date >= start && w.date <= end).sort((a, b) => (a.date < b.date ? 1 : -1))
  const matches = state.matches.filter(m => m.date >= start && m.date <= end).sort((a, b) => (a.date < b.date ? 1 : -1))
  const gymMinutes = sessions.reduce((s, w) => s + w.minutes, 0)
  const footballMinutes = matches.reduce((s, m) => s + m.minutes, 0)
  const target = state.settings.fitness.weeklyTarget
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i)
    return {
      date,
      gym: sessions.filter(w => w.date === date).length,
      football: matches.filter(m => m.date === date).length,
      isToday: date === today,
    }
  })
  return {
    start, end, sessions, matches, gymMinutes, footballMinutes,
    activeMinutes: gymMinutes + footballMinutes,
    target,
    pct: target > 0 ? Math.min(100, (sessions.length / target) * 100) : 0,
    days,
  }
}

export interface ExerciseStat {
  name: string
  key: string
  bestWeight: number
  bestReps: number
  bestVolume: number
  sets: number
  sessions: number
  lastDate: ISODate
}

/** Personal bests, one row per exercise name across every logged session. */
export function exercisePRs(state: AppState): ExerciseStat[] {
  const map = new Map<string, ExerciseStat>()
  for (const w of state.workouts) {
    for (const ex of w.exercises) {
      const key = ex.name.trim().toLowerCase()
      if (!key) continue
      let e = map.get(key)
      if (!e) {
        e = { name: ex.name.trim(), key, bestWeight: 0, bestReps: 0, bestVolume: 0, sets: 0, sessions: 0, lastDate: w.date }
        map.set(key, e)
      }
      e.sessions++
      if (w.date > e.lastDate) { e.lastDate = w.date; e.name = ex.name.trim() }
      let volume = 0
      for (const st of ex.sets) {
        volume += st.reps * st.weight
        e.sets++
        if (st.weight > e.bestWeight) { e.bestWeight = st.weight; e.bestReps = st.reps }
        else if (st.weight === e.bestWeight && st.reps > e.bestReps) e.bestReps = st.reps
      }
      if (volume > e.bestVolume) e.bestVolume = volume
    }
  }
  return [...map.values()].sort((a, b) => b.bestVolume - a.bestVolume)
}

/** Gym sessions and matches per week, oldest first — for the progress chart. */
export function activityWeeks(state: AppState, count = 8, today = todayISO()) {
  const { start } = weekRange(today)
  return Array.from({ length: count }, (_, i) => {
    const s = addDays(start, -(count - 1 - i) * 7)
    const e = addDays(s, 6)
    return {
      start: s,
      gym: state.workouts.filter(w => w.date >= s && w.date <= e).length,
      football: state.matches.filter(m => m.date >= s && m.date <= e).length,
      active: s <= today,
    }
  })
}

/** Next date of his regular weekly game, skipping today once a match is logged. */
export function nextFootball(state: AppState, today = todayISO()) {
  const slot = state.settings.fitness.football
  if (!slot) return null
  let delta = (slot.weekday - weekday(today) + 7) % 7
  if (delta === 0 && state.matches.some(m => m.date === today)) delta = 7
  return { date: addDays(today, delta), slot }
}

export const matchTotals = (state: AppState) => state.matches.reduce(
  (acc, m) => ({ matches: acc.matches + 1, goals: acc.goals + m.goals, assists: acc.assists + m.assists, minutes: acc.minutes + m.minutes }),
  { matches: 0, goals: 0, assists: 0, minutes: 0 },
)

/* ---------------- calendar ---------------- */
export type CalKind = 'task' | 'project' | 'bill' | 'leave' | 'event' | 'islamic' | 'holiday' | 'prayer' | 'gym' | 'football'
export interface CalItem { id: string; date: ISODate; time?: string; title: string; kind: CalKind; meta?: string; color?: string }

export const CAL_COLORS: Record<CalKind, string> = {
  task: '#3DF0A5', project: '#A78BFA', bill: '#F59E0B', leave: '#38BDF8',
  event: '#F472B6', islamic: '#34D399', holiday: '#EF4444', prayer: '#94A3B8',
  gym: GYM_COLOR, football: FOOTBALL_COLOR,
}

export function calendarItems(
  state: AppState, from: ISODate, to: ISODate, sources: Record<CalKind, boolean>, today = todayISO(),
): CalItem[] {
  const items: CalItem[] = []
  const push = (i: CalItem) => { if (i.date >= from && i.date <= to) items.push(i) }
  if (sources.task) for (const t of state.tasks) if (!t.archivedAt && t.due) push({ id: 't' + t.id, date: t.due, time: t.time, title: t.title, kind: 'task', meta: t.status })
  if (sources.project) for (const p of state.projects) if (p.deadline && !p.archived) push({ id: 'p' + p.id, date: p.deadline, title: p.name, kind: 'project', meta: p.status })
  if (sources.bill) for (const b of state.bills) if (b.active) push({ id: 'b' + b.id, date: b.dueDate, title: b.name, kind: 'bill', meta: String(b.amount) })
  if (sources.leave) for (const l of state.leaves) {
    let d = l.from
    let guard = 0
    while (d <= l.to && guard < 60) { push({ id: 'l' + l.id + d, date: d, title: l.note || l.type, kind: 'leave', meta: l.type }); d = addDays(d, 1); guard++ }
  }
  if (sources.gym) for (const w of state.workouts) push({ id: 'g' + w.id, date: w.date, time: w.start, title: w.name || '', kind: 'gym', meta: String(w.exercises.length) })
  if (sources.football) {
    for (const m of state.matches) push({ id: 'f' + m.id, date: m.date, time: m.time, title: m.location, kind: 'football', meta: 'match' })
    const slot = state.settings.fitness.football
    if (slot) {
      let d = addDays(from, (slot.weekday - weekday(from) + 7) % 7)
      let guard = 0
      while (d <= to && guard < 60) {
        if (!state.matches.some(m => m.date === d)) push({ id: 'fs' + d, date: d, time: slot.time || undefined, title: slot.location, kind: 'football', meta: 'slot' })
        d = addDays(d, 7)
        guard++
      }
    }
  }
  if (sources.event) for (const e of state.events) push({ id: 'e' + e.id, date: e.date, time: e.start, title: e.title, kind: 'event', meta: e.kind })
  if (sources.islamic) for (const o of occasionsBetween(from, to, state.settings.hijriOffset)) push({ id: 'i' + o.key + o.date, date: o.date, title: o.nameEn, kind: 'islamic', meta: o.nameAr })
  if (sources.holiday) {
    const years = new Set([from.slice(0, 4), to.slice(0, 4)])
    for (const y of years) for (const h of egyptHolidays(Number(y))) push({ id: 'h' + h.date, date: h.date, title: h.nameEn, kind: 'holiday', meta: h.nameAr })
  }
  if (sources.prayer) {
    let d = from
    let guard = 0
    while (d <= to && guard < 40) {
      const times = prayerTimes(d, state.settings.prayer)
      for (const [name, at] of Object.entries(times)) {
        const hh = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).format(at)
        push({ id: 'pr' + d + name, date: d, time: hh, title: name, kind: 'prayer' })
      }
      d = addDays(d, 1)
      guard++
    }
  }
  return items.sort((a, b) => (a.date === b.date ? (a.time || '').localeCompare(b.time || '') : a.date < b.date ? -1 : 1))
}

/* ---------------- islamic helpers ---------------- */
export function ramadanCountdown(state: AppState, today = todayISO()) {
  const h = hijriOf(today, state.settings.hijriOffset)
  if (h.m === 9) return { now: true, days: 0 }
  let cursor = today
  for (let i = 0; i < 400; i++) {
    const hh = hijriOf(cursor, state.settings.hijriOffset)
    if (hh.m === 9 && hh.d === 1) return { now: false, days: i }
    cursor = addDays(cursor, 1)
  }
  return { now: false, days: 0 }
}

export function prayerNameKey(p: PrayerName) {
  return ('deen.' + p) as 'deen.fajr' | 'deen.sunrise' | 'deen.dhuhr' | 'deen.asr' | 'deen.maghrib' | 'deen.isha'
}

export const weekdayNames = (lang: 'en' | 'ar') =>
  Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }).format(new Date(2024, 0, 7 + i)))
