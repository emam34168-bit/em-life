import React, { useMemo, useState } from 'react'
import {
  ArrowDownRight, ArrowUpRight, CalendarClock, ChevronRight, Clock3, GripVertical, Moon, HandHeart,
  Pencil, Plus, Sparkles, Target, TrendingUp, Wallet, ArrowUp, ArrowDown, Eye, EyeOff, BookOpen,
} from 'lucide-react'
import { useApp, useNow, useToday } from '../store'
import { useRouter } from '../router'
import {
  alerts, budgetStatus, dailyAllowance, fitnessWeek, FOOTBALL_COLOR, GYM_COLOR, habitStreak, isActiveProject,
  leaveStats, monthlySeries, prayerInfo, prayerNameKey, productivityScore, projectOutstanding, taskBuckets,
  upcomingBills, goalPct, totalBalance,
} from '../lib/derive'
import { diffDays, fmtClock, fmtDate, nowInTz, relativeDay, todayISO } from '../lib/dates'
import { hijriLabel } from '../lib/hijri'
import { verseOfDay, duaOfDay } from '../data/duas'
import { Card, Chip, EmptyState, Modal, Progress, SectionHead, cx } from '../components/ui'
import { AreaLine, Donut, GroupedBars, Ring } from '../components/charts'
import { splitCountdown } from '../lib/prayer'
import { pct } from '../lib/format'

const WIDGET_LABELS: Record<string, string> = {
  balance: 'Balance & budget', money: 'Income vs expenses', prayer: 'Next prayer',
  tasks: 'Today’s tasks', bills: 'Upcoming bills', deadlines: 'Deadlines',
  projects: 'Active projects', leave: 'Leave balance', habits: 'Habits today',
  goals: 'Goals progress', quran: 'Quran today', allowance: 'Daily allowance',
  activity: 'Activity this week',
}

export default function Dashboard() {
  const { state, t, lang, money, update, notify } = useApp()
  const { navigate } = useRouter()
  const today = useToday()
  const now = useNow(1000)
  const [customize, setCustomize] = useState(false)

  const month = today.slice(0, 7)
  const bs = budgetStatus(state, month)
  const series = useMemo(() => monthlySeries(state, 6, month), [state, month])
  const allowance = dailyAllowance(state, today)
  const buckets = taskBuckets(state, today)
  const bills = upcomingBills(state, 14, today)
  const leave = leaveStats(state, today)
  const projects = state.projects.filter(isActiveProject)
  const prayer = prayerInfo(state, now, today)
  const score = productivityScore(state, today)
  const verse = verseOfDay(today)
  const dua = duaOfDay(today)
  const tzNow = nowInTz(now)
  const greetingKey = tzNow.h < 5 ? 'dash.greeting.night' : tzNow.h < 12 ? 'dash.greeting.morning' : tzNow.h < 17 ? 'dash.greeting.afternoon' : tzNow.h < 22 ? 'dash.greeting.evening' : 'dash.greeting.night'
  const cd = splitCountdown(prayer.next.msLeft)
  const todayTasks = [...buckets.today, ...buckets.overdue].slice(0, 6)
  const upcomingDeadlines = [
    ...state.tasks.filter(x => !x.archivedAt && x.due && x.due > today && x.status !== 'done').map(x => ({ id: x.id, title: x.title, date: x.due!, kind: 'task' as const })),
    ...state.projects.filter(p => p.deadline && p.deadline > today && !p.archived).map(p => ({ id: p.id, title: p.name, date: p.deadline!, kind: 'project' as const })),
  ].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 5)
  const dueAlerts = alerts(state, today, lang)

  const widgets = [...state.settings.dashboard.widgets].sort((a, b) => a.order - b.order).filter(w => w.visible)
  const toggleWidget = (id: string) => update(d => {
    const w = d.settings.dashboard.widgets.find(x => x.id === id)
    if (w) w.visible = !w.visible
  })
  const moveWidget = (id: string, dir: -1 | 1) => update(d => {
    const list = [...d.settings.dashboard.widgets].sort((a, b) => a.order - b.order)
    const i = list.findIndex(w => w.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    const tmp = list[i].order
    list[i].order = list[j].order
    list[j].order = tmp
    d.settings.dashboard.widgets = list
  })
  const setSize = (id: string) => update(d => {
    const w = d.settings.dashboard.widgets.find(x => x.id === id)
    if (w) w.size = w.size === 'half' ? 'full' : 'half'
  })

  const completeTask = (id: string) => {
    update(d => {
      const task = d.tasks.find(x => x.id === id)
      if (!task) return
      task.status = 'done'
      task.completedAt = new Date().toISOString()
      if (task.recurring !== 'none' && task.due) {
        const next = new Date(task.due + 'T00:00:00')
        if (task.recurring === 'daily') next.setDate(next.getDate() + 1)
        if (task.recurring === 'weekly') next.setDate(next.getDate() + 7)
        if (task.recurring === 'monthly') next.setMonth(next.getMonth() + 1)
        d.tasks.push({ ...task, id: Math.random().toString(36).slice(2, 12), status: 'todo', completedAt: undefined, due: next.toISOString().slice(0, 10), subtasks: task.subtasks.map(s => ({ ...s, done: false })) })
      }
    })
    notify(t('common.saved'))
  }

  const togglePrayer = (name: string) => update(d => {
    const log = d.prayerLog[today] || {}
    log[name as 'fajr'] = !log[name as 'fajr']
    d.prayerLog[today] = log
  })

  const widget = (id: string) => {
    switch (id) {
      case 'balance': return (
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -end-16 -top-20 h-52 w-52 rounded-full bg-accent/[0.07] blur-3xl" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">{t('dash.balance')}</p>
                <p className="num mt-1.5 text-[30px] font-bold leading-none tracking-tight sm:text-[36px]">{money(totalBalance(state))}</p>
                <p className="mt-2 text-[11.5px] muted">{state.accounts.filter(a => !a.archived).length} {t('fin.accounts').toLowerCase()} · {t('settings.syncLocal')}</p>
              </div>
              <button onClick={() => navigate('/finance')} className="btn-ghost h-9 px-2.5 text-[11.5px]">
                {t('fin.title')} <ChevronRight size={14} className="rtl:rotate-180" />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div>
                <p className="label">{t('dash.income')}</p>
                <p className="num mt-1 flex items-center gap-1 text-[15px] font-bold text-good"><ArrowUpRight size={14} />{money(series[series.length - 1]?.income ?? 0, true)}</p>
              </div>
              <div>
                <p className="label">{t('dash.expenses')}</p>
                <p className="num mt-1 flex items-center gap-1 text-[15px] font-bold text-danger"><ArrowDownRight size={14} />{money(series[series.length - 1]?.expense ?? 0, true)}</p>
              </div>
              <div>
                <p className="label">{t('dash.budgetLeft')}</p>
                <p className={cx('num mt-1 text-[15px] font-bold', bs.remaining < 0 ? 'text-danger' : '')}>{money(Math.max(0, bs.remaining), true)}</p>
              </div>
            </div>
            {bs.budget > 0 && (
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] muted">
                  <span>{pct(bs.pct, lang)} {t('fin.budgetOf')}</span>
                  <span className="num">{money(bs.spent, true)} / {money(bs.budget, true)}</span>
                </div>
                <Progress value={bs.pct} tone={bs.pct >= 100 ? 'danger' : bs.pct >= 75 ? 'warn' : 'accent'} height={7} />
              </div>
            )}
          </div>
        </Card>
      )
      case 'money': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('fin.compare')} sub={t('common.week')} action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/finance')}>{t('common.viewAll')}</button>} />
          <GroupedBars data={series.map(s => ({ a: s.income, b: s.expense }))} labels={series.map(s => s.month.slice(5))} />
        </Card>
      )
      case 'prayer': return (
        <Card className="relative overflow-hidden p-4 sm:p-5">
          <div className="pointer-events-none absolute inset-0 pattern-islamic opacity-60" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div>
                <p className="label">{t('dash.nextPrayer')}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-[18px] font-bold">{t(prayerNameKey(prayer.next.name))}</span>
                  <span className="num text-[12.5px] muted">{fmtClock(prayer.next.at, lang)}</span>
                </p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accentSoft text-accent"><Moon size={17} /></span>
            </div>
            <p className="num mt-3 text-[26px] font-bold tracking-tight tabular-nums">
              {String(cd.h).padStart(2, '0')}:{String(cd.m).padStart(2, '0')}:{String(cd.s).padStart(2, '0')}
            </p>
            <p className="text-[11px] muted">{t('deen.remaining')}</p>
            <div className="mt-4 flex items-center justify-between gap-1">
              {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map(p => {
                const done = prayer.log[p]
                return (
                  <button key={p} onClick={() => togglePrayer(p)}
                    className={cx('flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium transition-colors',
                      done ? 'bg-accentSoft text-accent' : 'text-muted hover:bg-surface2')}>
                    <span className={cx('grid h-5 w-5 place-items-center rounded-full border text-[9px]',
                      done ? 'border-accent bg-accent text-accentInk' : 'border-line')}>{done ? '✓' : ''}</span>
                    {t(prayerNameKey(p))}
                  </button>
                )
              })}
            </div>
          </div>
        </Card>
      )
      case 'tasks': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('dash.todayTasks')} sub={`${buckets.today.length} ${t('common.today').toLowerCase()} · ${buckets.overdue.length} ${t('common.overdue').toLowerCase()}`}
            action={<button className="icon-btn" onClick={() => navigate('/work/tasks')} aria-label={t('tasks.add')}><ChevronRight size={16} className="rtl:rotate-180" /></button>} />
          {todayTasks.length === 0 ? <EmptyState title={t('dash.noTasks')} icon={<Sparkles size={18} />} /> : (
            <ul className="space-y-1">
              {todayTasks.map(task => (
                <li key={task.id} className="flex items-start gap-2.5 rounded-xl px-1 py-2 hover:bg-surface2/60">
                  <button onClick={() => completeTask(task.id)} aria-label={t('tasks.complete')}
                    className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border border-line hover:border-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{task.title}</p>
                    <p className="text-[10.5px] muted">
                      {task.due && relativeDay(task.due, lang, today)}
                      {task.due && task.due < today && <span className="text-danger"> · {t('common.overdue')}</span>}
                    </p>
                  </div>
                  {task.priority === 'high' && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-danger" />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )
      case 'bills': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('dash.bills')} action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/bills')}>{t('common.viewAll')}</button>} />
          {bills.length === 0 ? <EmptyState title={t('dash.noBills')} icon={<CalendarClock size={18} />} /> : (
            <ul className="divide-y divide-line">
              {bills.slice(0, 4).map(b => {
                const days = diffDays(b.dueDate, today)
                return (
                  <li key={b.id} className="flex items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{b.name}</p>
                      <p className="text-[10.5px] muted">{relativeDay(b.dueDate, lang, today)}</p>
                    </div>
                    <span className="num text-[12.5px] font-semibold">{money(b.amount)}</span>
                    {days <= 3 && <Chip tone={days <= 1 ? 'danger' : 'warn'}>{days <= 0 ? t('common.dueToday') : `${days}d`}</Chip>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )
      case 'deadlines': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('dash.deadlines')} action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/calendar')}>{t('common.viewAll')}</button>} />
          {upcomingDeadlines.length === 0 ? <EmptyState title={t('cal.noEvents')} icon={<CalendarClock size={18} />} /> : (
            <ul className="space-y-2">
              {upcomingDeadlines.map(d => (
                <li key={d.kind + d.id} className="flex items-center gap-2.5">
                  <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', d.kind === 'project' ? 'bg-[#A78BFA]' : 'bg-accent')} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{d.title}</span>
                  <span className="shrink-0 text-[10.5px] muted">{relativeDay(d.date, lang, today)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )
      case 'projects': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('dash.projects')} sub={`${projects.length} · ${t('work.outstanding')} ${money(state.projects.reduce((s, p) => s + projectOutstanding(p), 0), true)}`}
            action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/work')}>{t('common.viewAll')}</button>} />
          {projects.length === 0 ? <EmptyState title={t('dash.noProjects')} icon={<Target size={18} />} /> : (
            <ul className="space-y-2.5">
              {projects.slice(0, 4).map(p => {
                const done = p.deliverables.filter(d => d.done).length
                return (
                  <li key={p.id}>
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="min-w-0 truncate font-medium">{p.name}</span>
                      <span className="shrink-0 text-[10.5px] muted">{t(('work.' + (p.status === 'brief' ? 'briefReceived' : p.status === 'progress' ? 'inProgress' : p.status === 'internal' ? 'internalReview' : p.status === 'client' ? 'clientReview' : p.status)) as never)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress value={p.deliverables.length ? (done / p.deliverables.length) * 100 : 0} height={5} />
                      <span className="num shrink-0 text-[10px] muted">{done}/{p.deliverables.length || 0}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )
      case 'leave': return (
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="label">{t('dash.leave')}</p>
              <p className="num mt-1 text-[24px] font-bold">{leave.remaining}<span className="ms-1 text-[12px] font-medium muted">/ {leave.allowance}</span></p>
              <p className="mt-1 text-[11px] muted">{leave.used} {t('att.used')}</p>
            </div>
            <Ring value={leave.allowance ? (leave.remaining / leave.allowance) * 100 : 0} size={64} thickness={7} label={`${leave.remaining}`} sub={t('common.days')} />
          </div>
          <button className="btn-ghost mt-3 w-full" onClick={() => navigate('/attendance')}>{t('att.requestLeave')}</button>
        </Card>
      )
      case 'habits': {
        const done = state.habits.filter(h => (h.days[today] || 0) >= h.target).length
        return (
          <Card className="p-4 sm:p-5">
            <SectionHead title={t('dash.habits')} sub={`${done}/${state.habits.length}`} action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/goals')}>{t('common.viewAll')}</button>} />
            {state.habits.length === 0 ? <EmptyState title={t('goals.noHabits')} icon={<Target size={18} />} /> : (
              <ul className="space-y-2">
                {state.habits.slice(0, 4).map(h => {
                  const val = h.days[today] || 0
                  const complete = val >= h.target
                  return (
                    <li key={h.id} className="flex items-center gap-2.5">
                      <button
                        onClick={() => update(d => {
                          const habit = d.habits.find(x => x.id === h.id)
                          if (!habit) return
                          habit.days[today] = complete ? 0 : habit.target
                        })}
                        className={cx('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border text-[9px]',
                          complete ? 'border-accent bg-accent text-accentInk' : 'border-line')}
                        aria-label={h.title}
                      >{complete ? '✓' : ''}</button>
                      <span className="min-w-0 flex-1 truncate text-[12.5px]">{h.title}</span>
                      <span className="shrink-0 text-[10px] muted">{habitStreak(h, today)} {t('common.days')}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        )
      }
      case 'activity': {
        const fw = fitnessWeek(state, today)
        return (
          <Card className="p-4 sm:p-5">
            <SectionHead title={t('dash.activity')} sub={t('dash.activitySub')}
              action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/fitness')}>{t('common.viewAll')}</button>} />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <div className="flex items-center gap-3">
                <Ring value={fw.pct} size={62} thickness={7} color={GYM_COLOR} label={<span className="num text-[11px]">{fw.sessions.length}/{fw.target}</span>} />
                <div>
                  <p className="text-[11px] muted">{t('fitness.sessionsWeek')}</p>
                  <p className="num text-[16px] font-bold leading-tight">{fw.activeMinutes} <span className="text-[11px] font-medium muted">{t('common.minutes')}</span></p>
                  <p className="text-[10.5px] muted">{fw.matches.length} {t('fitness.matches')} · {t('fitness.footballShort')}</p>
                </div>
              </div>
              <div className="flex min-w-[180px] flex-1 items-end justify-between gap-1">
                {fw.days.map(d => (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex h-7 items-end gap-0.5">
                      {d.gym > 0 && <span className="w-1.5 rounded-sm" style={{ background: GYM_COLOR, height: 24 }} />}
                      {d.football > 0 && <span className="w-1.5 rounded-sm" style={{ background: FOOTBALL_COLOR, height: 16 }} />}
                      {!d.gym && !d.football && <span className="w-1.5 rounded-sm bg-line" style={{ height: 4 }} />}
                    </div>
                    <span className={cx('text-[9px]', d.isToday ? 'font-semibold text-accent' : 'muted')}>{fmtDate(d.date, lang, { weekday: 'narrow' })}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )
      }
      case 'goals': return (
        <Card className="p-4 sm:p-5">
          <SectionHead title={t('dash.goals')} action={<button className="text-[11.5px] font-semibold text-accent" onClick={() => navigate('/goals')}>{t('common.viewAll')}</button>} />
          {state.goals.length === 0 ? <EmptyState title={t('goals.noGoals')} icon={<Target size={18} />} /> : (
            <ul className="space-y-2.5">
              {state.goals.slice(0, 4).map(g => (
                <li key={g.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                    <span className="min-w-0 truncate">{g.title}</span>
                    <span className="num shrink-0 text-[10.5px] muted">{Math.round(goalPct(g))}%</span>
                  </div>
                  <Progress value={goalPct(g)} height={5} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )
      case 'quran': {
        const pages = state.quran.log[today] || 0
        const goal = state.quran.goalPerDay
        return (
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="label">{t('dash.quranGoal')}</p>
                <p className="num mt-1 text-[22px] font-bold">{pages}<span className="ms-1 text-[12px] font-medium muted">/ {goal}</span></p>
                <p className="mt-1 text-[11px] muted">{t('deen.quran')}</p>
              </div>
              <Ring value={goal ? (pages / goal) * 100 : 0} size={64} thickness={7} color="#3DF0A5" label={`${Math.min(100, Math.round(goal ? (pages / goal) * 100 : 0))}%`} />
            </div>
            <div className="mt-3 flex gap-1.5">
              {[1, 2, 5].map(n => (
                <button key={n} className="btn-ghost flex-1 px-2 text-[11.5px]" onClick={() => update(d => {
                  d.quran.log[today] = (d.quran.log[today] || 0) + n
                })}>+{n}</button>
              ))}
            </div>
          </Card>
        )
      }
      case 'allowance': return (
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="label">{t('dash.allowance')}</p>
              <p className="num mt-1 text-[22px] font-bold">{money(allowance.perDay)}</p>
              <p className="mt-1 text-[11px] muted">{t('fin.dailyAllowance', { x: money(allowance.perDay) })}</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accentSoft text-accent"><TrendingUp size={18} /></span>
          </div>
        </Card>
      )
      default: return null
    }
  }

  return (
    <div className="space-y-4">
      {/* hero */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="h1 hidden truncate lg:block">{t(greetingKey)}{state.settings.name ? `, ${state.settings.name}` : ''}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-accentSoft text-accent"><TrendingUp size={12} /></span>
            <div>
              <p className="text-[9px] uppercase tracking-wide muted">{t('tasks.score')}</p>
              <p className="num text-[12.5px] font-bold leading-none">{score.score}</p>
            </div>
          </div>
          <button className="btn-ghost h-9 px-2.5" onClick={() => setCustomize(true)}><Pencil size={14} /><span className="hidden sm:inline">{t('dash.customize')}</span></button>
        </div>
      </div>

      {dueAlerts.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-warn/25 bg-warn/[0.07] px-3.5 py-2.5">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-warn" />
          <p className="text-[12px]">{dueAlerts[0].title} — <span className="muted">{dueAlerts[0].body}</span></p>
          <button className="ms-auto shrink-0 whitespace-nowrap text-[11px] font-semibold text-warn" onClick={() => navigate(dueAlerts[0].kind === 'bill' ? '/bills' : dueAlerts[0].kind === 'budget' ? '/finance' : '/work/tasks')}>{t('common.viewAll')}</button>
        </div>
      )}

      <div className="dashboard-widgets grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        {widgets.map(w => (
          <div key={w.id} className={w.size === 'full' ? 'col-span-2 lg:col-span-6' : 'col-span-2 sm:col-span-1 lg:col-span-3'}>
            {widget(w.id)}
          </div>
        ))}
      </div>

      {/* daily reminder */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex-1">
            <p className="label flex items-center gap-1.5"><BookOpen size={12} /> {t('dash.reminder')}</p>
            <p className="mt-2 text-[15px] leading-relaxed" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{verse.ar}</p>
            <p className="mt-1.5 text-[12px] muted">{verse.en}</p>
            <p className="mt-1 text-[10.5px] text-accent">{verse.ref}</p>
          </div>
          <div className="hidden h-16 w-px bg-line sm:block" />
          <div className="flex-1">
            <p className="label flex items-center gap-1.5"><HandHeart size={12} /> {t('deen.dua')}</p>
            <p className="mt-2 text-[14px] leading-relaxed" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{dua.ar}</p>
            <p className="mt-1.5 text-[11.5px] muted">{dua.en}</p>
            <button className="mt-1.5 text-[10.5px] font-semibold text-accent" onClick={() => navigate('/deen?tab=dua')}>{dua.source}</button>
          </div>
        </div>
      </Card>

      {/* customize */}
      <Modal open={customize} onClose={() => setCustomize(false)} title={t('dash.widgets')}
        footer={<button className="btn-primary" onClick={() => setCustomize(false)}>{t('common.done')}</button>}>
        <ul className="space-y-1.5">
          {[...state.settings.dashboard.widgets].sort((a, b) => a.order - b.order).map(w => (
            <li key={w.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface2/40 px-2.5 py-2">
              <GripVertical size={14} className="muted" />
              <span className={cx('flex-1 text-[12.5px]', !w.visible && 'muted line-through')}>{WIDGET_LABELS[w.id] || w.id}</span>
              <button className="icon-btn h-7 w-7" onClick={() => setSize(w.id)} title="size">
                <span className="text-[9px] font-bold">{w.size === 'half' ? '½' : '1'}</span>
              </button>
              <button className="icon-btn h-7 w-7" onClick={() => moveWidget(w.id, -1)} aria-label="up"><ArrowUp size={13} /></button>
              <button className="icon-btn h-7 w-7" onClick={() => moveWidget(w.id, 1)} aria-label="down"><ArrowDown size={13} /></button>
              <button className="icon-btn h-7 w-7" onClick={() => toggleWidget(w.id)} aria-label="toggle">
                {w.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  )
}
