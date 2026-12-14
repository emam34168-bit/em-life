import React, { useState } from 'react'
import { CalendarDays, Check, ClipboardList, Dumbbell, ListChecks, Plus } from 'lucide-react'
import { useRouter } from '../router'
import { useApp, useToday } from '../store'
import { todayISO, uid } from '../lib/dates'
import { setTaskStatus, tasksForDate } from '../lib/taskDay'
import type { Task } from '../types'
import TaskArchive from '../components/TaskArchive'
import { Card, Field, Input, Modal, PageHead, Select, cx } from '../components/ui'

export default function DailyTasks() {
  const { state, update, lang } = useApp()
  const { navigate } = useRouter()
  const today = useToday()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Task['category']>('personal')
  const rows = tasksForDate(state.tasks, today)
  const completed = rows.filter(task => task.status === 'done').length
  const l = (ar: string, en: string) => lang === 'ar' ? ar : en
  const number = (n: number) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB').format(n)
  const add = () => {
    const value = title.trim()
    if (!value) return
    const now = new Date()
    const id = uid()
    update(d => {
      d.tasks.push({ id, title: value, due: todayISO(now), category, priority: 'medium', status: 'todo', subtasks: [], recurring: 'none', order: d.tasks.length, createdAt: now.toISOString() })
    })
    setOpen(false)
    setTitle('')
    setCategory('personal')
  }
  return (
    <div>
      <PageHead title={l('مهام النهارده', 'Today’s tasks')} sub={l('دوس على المهمة لما تخلّصها.', 'Tap a task when you finish it.')}
        action={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} />{l('مهمة جديدة', 'New task')}</button>} />
      <Card className="mb-4 border-accent/30 bg-accentSoft p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold">{l('إنجاز النهارده', 'Today’s progress')}</p>
            <p className="mt-2 text-4xl font-extrabold leading-tight text-accent tabular-nums" aria-live="polite" data-testid="daily-progress">
              {number(completed)} <span className="text-base font-bold muted">{l('من', 'of')} {number(rows.length)}</span>
            </p>
            <p className="mt-1 text-xs muted">{l('المتبقي', 'Remaining')}: {number(rows.length - completed)}</p>
          </div>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface text-accent"><ListChecks size={24} aria-hidden="true" /></span>
        </div>
        <progress className="mt-4 block h-2.5 w-full accent-[var(--accent)]" value={completed} max={rows.length || 1} aria-label={l('مهام النهارده المكتملة', 'Today’s completed tasks')} />
      </Card>
      {rows.length > 0 ? <Card className="mb-4 divide-y divide-line overflow-hidden">
        {rows.map(task => {
          const done = task.status === 'done'
          return <button type="button" key={task.id} aria-pressed={done}
            className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-surface2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onClick={() => update(d => {
              const current = d.tasks.find(x => x.id === task.id)
              if (current) setTaskStatus(d.tasks, current.id, current.status === 'done' ? (current.statusBeforeDone ?? 'todo') : 'done')
            })}>
            <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-full border-2', done ? 'border-accent bg-accent text-accentInk' : 'border-muted')} aria-hidden="true">{done && <Check size={17} />}</span>
            <span className={cx('min-w-0 break-words text-sm font-semibold', done && 'line-through muted')}>{task.title}</span>
          </button>
        })}
      </Card> : <Card className="mb-4 p-5 text-sm muted"><ClipboardList size={20} className="mb-2 text-accent" />{l('مفيش مهام للنهارده لسه.', 'No tasks planned for today yet.')}</Card>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => navigate('/work/tasks?view=all')}><CalendarDays size={16} />{l('كل المهام', 'All tasks')}</button>
        <button type="button" className="btn-ghost" onClick={() => navigate('/gym')}><Dumbbell size={16} />{l('ستريك الجيم', 'Gym streak')}</button>
        <TaskArchive />
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={l('مهمة النهارده', 'Task for today')}
        footer={<button type="submit" form="em-daily-task-form" className="btn-primary" disabled={!title.trim()}>{l('حفظ', 'Save')}</button>}>
        <form id="em-daily-task-form" onSubmit={event => { event.preventDefault(); add() }}>
          <Field label={l('اسم المهمة', 'Task name')}>
            <Input autoFocus required maxLength={180} value={title} onChange={event => setTitle(event.target.value)} />
          </Field>
          <Field label={l('التصنيف', 'Category')}>
            <Select value={category} onChange={event => setCategory(event.target.value as Task['category'])}>
              <option value="personal">{l('شخصي', 'Personal')}</option>
              <option value="work">{l('شغل', 'Work')}</option>
              <option value="freelance">{l('فريلانس', 'Freelance')}</option>
            </Select>
          </Field>
        </form>
      </Modal>
    </div>
  )
}
