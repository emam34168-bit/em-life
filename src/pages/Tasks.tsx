import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays, CheckCircle2, Circle, Clock, Flame, GripVertical, LayoutGrid, List, Pause,
  Play, Plus, RotateCcw, Timer, Trash2, Zap,
} from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { productivityScore, taskBuckets } from '../lib/derive'
import { addDays, fmtDate, todayISO, uid, weekday, startOfWeek } from '../lib/dates'
import { Card, Chip, EmptyState, Field, Input, Modal, PageHead, Progress, SectionHead, Segmented, Select, Textarea, cx } from '../components/ui'
import { Ring } from '../components/charts'
import type { Priority, Task, TaskStatus } from '../types'

type TaskDraft = { title: string; due?: string; category?: Task['category'] }

const PRIORITY_TONE: Record<Priority, string> = { low: '#94A3B8', medium: '#F59E0B', high: '#EF4444' }

export default function Tasks() {
  const { state, t, lang, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list')
  const [filter, setFilter] = useState<'today' | 'upcoming' | 'overdue' | 'all' | 'done'>('today')
  const [modal, setModal] = useState<{ open: boolean; edit?: Task; status?: TaskStatus; draft?: TaskDraft }>({ open: false })
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (route.params.get('new') !== 'task') return
    const title = (route.params.get('title') ?? '').trim().slice(0, 180)
    const rawDue = route.params.get('due') ?? ''
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? new Date(rawDue + 'T00:00:00Z') : null
    const due = date && Number.isFinite(+date) && date.toISOString().slice(0, 10) === rawDue ? rawDue : undefined
    const rawCategory = route.params.get('category')
    const category = rawCategory === 'work' || rawCategory === 'freelance' ? rawCategory : undefined
    const existing = title && state.tasks.find(task => task.title === title && task.due === due)
    if (existing) setModal({ open: true, edit: existing })
    else setModal({ open: true, draft: title ? { title, due, category } : undefined })
    navigate('/work/tasks', { replace: true })
  }, [route.params, state.tasks, navigate])

  const buckets = taskBuckets(state, today)
  const score = productivityScore(state, today)

  const visible = useMemo(() => {
    const all = [...state.tasks].sort((a, b) => a.order - b.order)
    switch (filter) {
      case 'today': return [...buckets.overdue, ...buckets.today]
      case 'upcoming': return buckets.upcoming
      case 'overdue': return buckets.overdue
      case 'done': return buckets.done
      default: return all
    }
  }, [state.tasks, filter, buckets])

  const setStatus = (id: string, status: TaskStatus) => update(d => {
    const task = d.tasks.find(x => x.id === id)
    if (!task) return
    task.status = status
    task.completedAt = status === 'done' ? new Date().toISOString() : undefined
    if (status === 'done' && task.recurring !== 'none' && task.due) {
      const next = new Date(task.due + 'T00:00:00')
      if (task.recurring === 'daily') next.setDate(next.getDate() + 1)
      if (task.recurring === 'weekly') next.setDate(next.getDate() + 7)
      if (task.recurring === 'monthly') next.setMonth(next.getMonth() + 1)
      d.tasks.push({ ...task, id: uid(), status: 'todo', completedAt: undefined, due: next.toISOString().slice(0, 10), subtasks: task.subtasks.map(s => ({ ...s, done: false })) })
    }
  })

  const removeTask = async (id: string) => {
    if (await ask(t('tasks.deleteTask'))) {
      update(d => { d.tasks = d.tasks.filter(x => x.id !== id) })
      notify(t('common.deleted'))
    }
  }

  const toggleSub = (taskId: string, subId: string) => update(d => {
    const task = d.tasks.find(x => x.id === taskId)
    const sub = task?.subtasks.find(s => s.id === subId)
    if (sub) sub.done = !sub.done
  })

  const counts = {
    today: buckets.today.length, upcoming: buckets.upcoming.length, overdue: buckets.overdue.length,
    all: state.tasks.length, done: buckets.done.length,
  }

  return (
    <div>
      <PageHead title={lang === 'ar' ? 'مهام الشغل' : 'Work tasks'} sub={t('tasks.sub')} action={
        <button className="btn-primary" onClick={() => setModal({ open: true })}><Plus size={15} />{t('tasks.add')}</button>
      } />

      <div className="mb-4 grid gap-3 lg:grid-cols-4">
        <Card className="p-4 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented value={view} onChange={setView} options={[
              { value: 'list', label: t('tasks.list'), icon: <List size={13} /> },
              { value: 'board', label: t('tasks.board'), icon: <LayoutGrid size={13} /> },
              { value: 'calendar', label: t('tasks.calendar'), icon: <CalendarDays size={13} /> },
            ]} />
            <div className="flex flex-wrap gap-1">
              {(['today', 'upcoming', 'overdue', 'all', 'done'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={cx('rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors',
                    filter === f ? 'bg-accentSoft text-accent' : 'text-muted hover:bg-surface2')}>
                  {t(('tasks.' + f) as never)} <span className="num opacity-60">{counts[f]}</span>
                </button>
              ))}
            </div>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Ring value={score.score} size={54} thickness={6} label={<span className="text-[12px]">{score.score}</span>} />
          <div className="min-w-0">
            <p className="label">{t('tasks.score')}</p>
            <p className="text-[11px] muted">{t('tasks.scoreHint')}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3">
          {view === 'list' && (
            <Card className="overflow-hidden">
              {visible.length === 0 ? (
                <div className="p-4"><EmptyState title={t('tasks.noTasks')} icon={<CheckCircle2 size={18} />}
                  action={<button className="btn-primary" onClick={() => setModal({ open: true })}><Plus size={15} />{t('tasks.add')}</button>} /></div>
              ) : (
                <ul className="divide-y divide-line">
                  {visible.map(task => (
                    <li key={task.id} className="group px-3 py-2.5 sm:px-4">
                      <div className="flex items-start gap-3">
                        <button onClick={() => setStatus(task.id, task.status === 'done' ? 'todo' : 'done')}
                          className="mt-0.5 shrink-0" aria-label={t('tasks.complete')}>
                          {task.status === 'done'
                            ? <CheckCircle2 size={19} className="text-accent" />
                            : <Circle size={19} className={cx(task.due && task.due < today ? 'text-danger' : 'muted')} />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <button className="block w-full text-start" onClick={() => setExpanded(expanded === task.id ? null : task.id)}>
                            <p className={cx('truncate text-[13.5px] font-medium', task.status === 'done' && 'muted line-through')}>{task.title}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="chip-muted">{t(('tasks.' + task.category) as never)}</span>
                              {task.due && (
                                <span className={cx('chip', task.due < today && task.status !== 'done' ? 'bg-danger/10 text-danger' : 'bg-surface2 text-muted')}>
                                  <Clock size={10} />{fmtDate(task.due, lang, { day: 'numeric', month: 'short' })}
                                </span>
                              )}
                              {task.recurring !== 'none' && <span className="chip-muted"><RotateCcw size={10} />{t(('tasks.' + task.recurring) as never)}</span>}
                              {task.subtasks.length > 0 && (
                                <span className="chip-muted">{task.subtasks.filter(s => s.done).length}/{task.subtasks.length}</span>
                              )}
                              {task.priority !== 'low' && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: PRIORITY_TONE[task.priority] }}>
                                  <Flame size={10} />{t(('tasks.' + task.priority) as never)}
                                </span>
                              )}
                              {task.status === 'doing' && <Chip tone="accent">{t('tasks.doing')}</Chip>}
                            </div>
                          </button>
                          {expanded === task.id && (
                            <div className="mt-3 space-y-2 rounded-xl bg-surface2/50 p-3">
                              {task.notes && <p className="text-[12px] muted">{task.notes}</p>}
                              {task.subtasks.length > 0 && (
                                <ul className="space-y-1.5">
                                  {task.subtasks.map(s => (
                                    <li key={s.id} className="flex items-center gap-2">
                                      <button onClick={() => toggleSub(task.id, s.id)} className="shrink-0">
                                        {s.done ? <CheckCircle2 size={15} className="text-accent" /> : <Circle size={15} className="muted" />}
                                      </button>
                                      <span className={cx('text-[12px]', s.done && 'muted line-through')}>{s.title}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {(['todo', 'doing', 'done'] as TaskStatus[]).map(s => (
                                  <button key={s} onClick={() => setStatus(task.id, s)}
                                    className={cx('rounded-lg px-2 py-1 text-[11px] font-semibold', task.status === s ? 'bg-accent text-accentInk' : 'bg-surface text-muted')}>
                                    {t(('tasks.' + s) as never)}
                                  </button>
                                ))}
                                <button className="ms-auto text-[11px] font-semibold text-accent" onClick={() => setModal({ open: true, edit: task })}>{t('common.edit')}</button>
                                <button className="text-[11px] font-semibold text-danger" onClick={() => removeTask(task.id)}>{t('common.delete')}</button>
                              </div>
                            </div>
                          )}
                        </div>
                        <button className="icon-btn h-7 w-7 shrink-0 opacity-0 transition group-hover:opacity-100" onClick={() => setModal({ open: true, edit: task })} aria-label={t('common.edit')}>
                          <GripVertical size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {view === 'board' && <Board tasks={visible} onMove={setStatus} onEdit={(task) => setModal({ open: true, edit: task })} onAdd={(status) => setModal({ open: true, status })} />}
          {view === 'calendar' && <TaskCalendar tasks={state.tasks} today={today} onEdit={(task) => setModal({ open: true, edit: task })} />}
        </div>

        <Pomodoro />
      </div>

      <TaskModal open={modal.open} edit={modal.edit} initialStatus={modal.status} draft={modal.draft} onClose={() => setModal({ open: false })} />
    </div>
  )
}

function Board({ tasks, onMove, onEdit, onAdd }: {
  tasks: Task[]; onMove: (id: string, s: TaskStatus) => void; onEdit: (t: Task) => void; onAdd: (s: TaskStatus) => void
}) {
  const { t, lang, state } = useApp()
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)
  const cols: { key: TaskStatus; label: string }[] = [
    { key: 'todo', label: t('tasks.todo') }, { key: 'doing', label: t('tasks.doing') }, { key: 'done', label: t('tasks.done') },
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {cols.map(col => {
        const items = tasks.filter(x => x.status === col.key)
        return (
          <div key={col.key}
            onDragOver={e => { e.preventDefault(); setDragOver(col.key) }}
            onDragLeave={() => setDragOver(null)}
            onDrop={e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (id) onMove(id, col.key); setDragOver(null) }}
            className={cx('rounded-2xl border border-line bg-surface/60 p-2.5 transition-colors', dragOver === col.key && 'border-accent/60 bg-accentSoft/30')}>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[12px] font-semibold">{col.label} <span className="num muted">{items.length}</span></span>
              <button className="icon-btn h-6 w-6" onClick={() => onAdd(col.key)} aria-label={t('tasks.add')}><Plus size={13} /></button>
            </div>
            <div className="space-y-2">
              {items.length === 0 && <p className="rounded-xl border border-dashed border-line py-6 text-center text-[11px] muted">{t('tasks.dropHere')}</p>}
              {items.map(task => (
                <button key={task.id} draggable onDragStart={e => e.dataTransfer.setData('text/plain', task.id)}
                  onClick={() => onEdit(task)}
                  className="w-full cursor-grab rounded-xl border border-line bg-surface p-2.5 text-start active:cursor-grabbing">
                  <p className={cx('text-[12.5px] font-medium', task.status === 'done' && 'muted line-through')}>{task.title}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {task.due && <span className="text-[10px] muted">{fmtDate(task.due, lang)}</span>}
                    {task.priority !== 'low' && <span className="h-1.5 w-1.5 rounded-full" style={{ background: PRIORITY_TONE[task.priority] }} />}
                    {task.subtasks.length > 0 && <span className="ms-auto text-[9.5px] muted">{task.subtasks.filter(s => s.done).length}/{task.subtasks.length}</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TaskCalendar({ tasks, today, onEdit }: { tasks: Task[]; today: string; onEdit: (t: Task) => void }) {
  const { lang } = useApp()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const startOffset = (first.getDay() + 1) % 7
  const days = new Date(y, m, 0).getDate()
  const cells: (string | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)]
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <Card className="p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[13px] font-semibold">{fmtDate(month + '-01', lang, { month: 'long', year: 'numeric' })}</p>
        <div className="flex gap-1">
          <button className="icon-btn" onClick={() => { const d = new Date(y, m - 2, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }}>‹</button>
          <button className="icon-btn" onClick={() => { const d = new Date(y, m, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }}>›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] muted">
        {wd.map(d => <span key={d} className="py-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) => {
          const dayTasks = date ? tasks.filter(x => x.due === date) : []
          return (
            <div key={i} className={cx('min-h-[58px] rounded-lg border p-1', date === today ? 'border-accent/50 bg-accentSoft/30' : 'border-line/60')}>
              {date && <span className={cx('text-[10px]', date === today ? 'font-bold text-accent' : 'muted')}>{Number(date.slice(8))}</span>}
              <div className="mt-0.5 space-y-0.5">
                {dayTasks.slice(0, 2).map(x => (
                  <button key={x.id} onClick={() => onEdit(x)} className="block w-full truncate rounded bg-surface2 px-1 py-0.5 text-start text-[9px] hover:bg-line">
                    {x.title}
                  </button>
                ))}
                {dayTasks.length > 2 && <span className="text-[8.5px] muted">+{dayTasks.length - 2}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function Pomodoro() {
  const { state, t, update, notify } = useApp()
  const today = todayISO()
  const [seconds, setSeconds] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const tick = useRef<number | null>(null)
  const focus = state.focus.find(f => f.date === today) || { date: today, sessions: 0, minutes: 0 }

  useEffect(() => {
    if (!running) return
    tick.current = window.setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          setRunning(false)
          update(d => {
            const entry = d.focus.find(f => f.date === today)
            if (entry) { entry.sessions += 1; entry.minutes += 25 }
            else d.focus.push({ date: today, sessions: 1, minutes: 25 })
          })
          notify(t('common.saved'))
          return 25 * 60
        }
        return s - 1
      })
    }, 1000)
    return () => { if (tick.current) window.clearInterval(tick.current) }
  }, [running, today, update, notify, t])

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60

  return (
    <Card className="p-4 sm:p-5">
      <SectionHead title={t('tasks.pomodoro')} sub={`${focus.sessions} ${t('tasks.sessions')}`} />
      <div className="flex flex-col items-center py-2">
        <div className="relative">
          <Ring value={((25 * 60 - seconds) / (25 * 60)) * 100} size={132} thickness={9}
            label={<span className="num text-[24px]">{String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}</span>}
            sub="25 min" />
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button className="btn-primary flex-1" onClick={() => setRunning(r => !r)}>
            {running ? <><Pause size={14} />{t('tasks.pause')}</> : <><Play size={14} />{t('tasks.start')}</>}
          </button>
          <button className="btn-ghost" onClick={() => { setRunning(false); setSeconds(25 * 60) }} aria-label={t('tasks.reset')}><RotateCcw size={14} /></button>
        </div>
        <div className="mt-3 flex w-full items-center justify-between rounded-xl bg-surface2/60 px-3 py-2 text-[11px]">
          <span className="flex items-center gap-1.5 muted"><Timer size={12} />{t('tasks.sessions')}</span>
          <span className="num font-semibold">{focus.sessions} · {focus.minutes} {t('common.minutes')}</span>
        </div>
      </div>
    </Card>
  )
}

function TaskModal({ open, edit, initialStatus, draft, onClose }: { open: boolean; edit?: Task; initialStatus?: TaskStatus; draft?: TaskDraft; onClose: () => void }) {
  const { state, t, update, notify, ask } = useApp()
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [category, setCategory] = useState<Task['category']>('personal')
  const [priority, setPriority] = useState<Priority>('medium')
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [due, setDue] = useState('')
  const [recurring, setRecurring] = useState<Task['recurring']>('none')
  const [projectId, setProjectId] = useState('')
  const [subs, setSubs] = useState<{ id: string; title: string; done: boolean }[]>([])
  const [newSub, setNewSub] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(edit?.title ?? draft?.title ?? '')
    setNotes(edit?.notes || '')
    setCategory(edit?.category ?? draft?.category ?? 'personal')
    setPriority(edit?.priority || 'medium')
    setStatus(edit?.status || initialStatus || 'todo')
    setDue(edit?.due ?? draft?.due ?? '')
    setRecurring(edit?.recurring || 'none')
    setProjectId(edit?.projectId || '')
    setSubs(edit?.subtasks || [])
    setNewSub('')
  }, [open, edit, initialStatus, draft])

  const save = () => {
    if (!title.trim()) return
    update(d => {
      if (edit) {
        const task = d.tasks.find(x => x.id === edit.id)
        if (task) Object.assign(task, { title: title.trim(), notes, category, priority, status, due: due || undefined, recurring, projectId: projectId || undefined, subtasks: subs, completedAt: status === 'done' ? (task.completedAt || new Date().toISOString()) : undefined })
      } else {
        d.tasks.push({
          id: uid(), title: title.trim(), notes, category, priority, status, due: due || undefined,
          recurring, projectId: projectId || undefined, subtasks: subs, order: d.tasks.length,
          createdAt: new Date().toISOString(), completedAt: status === 'done' ? new Date().toISOString() : undefined,
        })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('tasks.add')} wide
      footer={<>
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={title} onChange={e => setTitle(e.target.value)} placeholder={t('tasks.add')} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('common.category')}>
            <Select value={category} onChange={e => setCategory(e.target.value as Task['category'])}>
              <option value="personal">{t('tasks.personal')}</option>
              <option value="work">{t('tasks.work')}</option>
              <option value="freelance">{t('tasks.freelance')}</option>
            </Select>
          </Field>
          <Field label={t('tasks.priority')}>
            <Select value={priority} onChange={e => setPriority(e.target.value as Priority)}>
              <option value="low">{t('tasks.low')}</option>
              <option value="medium">{t('tasks.medium')}</option>
              <option value="high">{t('tasks.high')}</option>
            </Select>
          </Field>
          <Field label={t('tasks.due')}><Input type="date" value={due} onChange={e => setDue(e.target.value)} /></Field>
          <Field label={t('tasks.recurring')}>
            <Select value={recurring} onChange={e => setRecurring(e.target.value as Task['recurring'])}>
              <option value="none">{t('tasks.repeatNone')}</option>
              <option value="daily">{t('tasks.daily')}</option>
              <option value="weekly">{t('tasks.weekly')}</option>
              <option value="monthly">{t('tasks.monthly')}</option>
            </Select>
          </Field>
        </div>
        <Field label={t('work.projects')}>
          <Select value={projectId} onChange={e => setProjectId(e.target.value)}>
            <option value="">{t('common.none')}</option>
            {state.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label={t('common.notes')}><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></Field>
        <div>
          <p className="mb-1.5 text-[12px] font-medium muted">{t('tasks.subtasks')}</p>
          <ul className="space-y-1.5">
            {subs.map(s => (
              <li key={s.id} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1.5">
                <input type="checkbox" checked={s.done} onChange={() => setSubs(subs.map(x => x.id === s.id ? { ...x, done: !x.done } : x))} className="accent-[var(--accent)]" />
                <span className={cx('flex-1 text-[12.5px]', s.done && 'muted line-through')}>{s.title}</span>
                <button className="icon-btn h-6 w-6 hover:text-danger" onClick={() => setSubs(subs.filter(x => x.id !== s.id))} aria-label={t('common.delete')}><Trash2 size={12} /></button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Input value={newSub} onChange={e => setNewSub(e.target.value)} placeholder={t('tasks.addSubtask')} className="py-2"
              onKeyDown={e => { if (e.key === 'Enter' && newSub.trim()) { setSubs([...subs, { id: uid(), title: newSub.trim(), done: false }]); setNewSub('') } }} />
            <button className="btn-ghost px-3" onClick={() => { if (newSub.trim()) { setSubs([...subs, { id: uid(), title: newSub.trim(), done: false }]); setNewSub('') } }}><Plus size={14} /></button>
          </div>
        </div>
        {edit && (
          <div className="flex gap-1.5 border-t border-line pt-3">
            {(['todo', 'doing', 'done'] as TaskStatus[]).map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={cx('rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold', status === s ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>
                {t(('tasks.' + s) as never)}
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
