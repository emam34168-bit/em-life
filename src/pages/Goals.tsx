import React, { useEffect, useMemo, useState } from 'react'
import { Activity, Check, Dumbbell, Flame, Plus, Target, Trash2, TrendingUp } from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { goalPct, habitBestStreak, habitStreak, habitWeek } from '../lib/derive'
import { addDays, diffDays, fmtDate, uid } from '../lib/dates'
import { Card, Chip, EmptyState, Field, Input, Modal, PageHead, Progress, SectionHead, Segmented, Select, cx } from '../components/ui'
import { MiniBars, Ring } from '../components/charts'
import type { Goal, GoalCategory, Habit } from '../types'

const GOAL_TONE: Record<GoalCategory, string> = {
  financial: '#22C55E', career: '#A78BFA', learning: '#38BDF8', fitness: '#F59E0B', religious: '#3DF0A5',
}

export default function Goals() {
  const { state, t, lang, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [tab, setTab] = useState<'goals' | 'habits'>('goals')
  const [goalModal, setGoalModal] = useState<{ open: boolean; edit?: Goal }>({ open: false })
  const [habitModal, setHabitModal] = useState<{ open: boolean; edit?: Habit }>({ open: false })

  useEffect(() => {
    if (route.params.get('new') === 'habit') { setHabitModal({ open: true }); navigate('/goals', { replace: true }) }
    if (route.params.get('new') === 'goal') { setGoalModal({ open: true }); navigate('/goals', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const habitsDone = state.habits.filter(h => (h.days[today] || 0) >= h.target).length
  const monthStart = today.slice(0, 7) + '-01'
  const habitMonthPct = useMemo(() => {
    if (!state.habits.length) return 0
    const days = Math.max(1, diffDays(today, monthStart) + 1)
    const total = state.habits.length * days
    const done = state.habits.reduce((s, h) => s + Object.entries(h.days).filter(([d, v]) => d >= monthStart && d <= today && v >= h.target).length, 0)
    return Math.round((done / total) * 100)
  }, [state.habits, today, monthStart])

  return (
    <div>
      <PageHead title={t('goals.title')} sub={t('goals.sub')} action={
        tab === 'goals'
          ? <button className="btn-primary" onClick={() => setGoalModal({ open: true })}><Plus size={15} />{t('goals.addGoal')}</button>
          : <button className="btn-primary" onClick={() => setHabitModal({ open: true })}><Plus size={15} />{t('goals.addHabit')}</button>
      } />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="label">{t('goals.goals')}</p>
          <p className="num mt-1 text-[20px] font-bold">{state.goals.length}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('goals.habits')}</p>
          <p className="num mt-1 text-[20px] font-bold">{state.habits.length}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('goals.doneToday')}</p>
          <p className="num mt-1 text-[20px] font-bold">{habitsDone}/{state.habits.length}</p>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Ring value={habitMonthPct} size={46} thickness={5} label={<span className="text-[11px]">{habitMonthPct}%</span>} />
          <div>
            <p className="label">{t('goals.monthProgress')}</p>
            <p className="text-[11px] muted">{t('goals.habits')}</p>
          </div>
        </Card>
      </div>

      <Segmented className="mb-4" value={tab} onChange={setTab} options={[
        { value: 'goals', label: t('goals.goals') }, { value: 'habits', label: t('goals.habits') },
      ]} />

      {tab === 'goals' && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {state.goals.length === 0 && <div className="sm:col-span-2 xl:col-span-3"><EmptyState title={t('goals.noGoals')} icon={<Target size={18} />}
            action={<button className="btn-primary" onClick={() => setGoalModal({ open: true })}><Plus size={15} />{t('goals.addGoal')}</button>} /></div>}
          {state.goals.map(g => {
            const pct = goalPct(g)
            return (
              <Card key={g.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">{g.title}</p>
                    <Chip className="mt-1" tone="muted">{t(('goals.' + g.category) as never)}</Chip>
                  </div>
                  <Ring value={pct} size={52} thickness={5} color={GOAL_TONE[g.category]} label={<span className="text-[10px]">{Math.round(pct)}%</span>} />
                </div>
                <div className="mt-3 flex items-end justify-between text-[11.5px]">
                  <span className="num font-semibold">{g.current} <span className="muted">/ {g.target} {g.unit}</span></span>
                  {g.deadline && <span className="muted">{fmtDate(g.deadline, lang)}</span>}
                </div>
                <Progress className="mt-2" value={pct} height={5} />
                <div className="mt-3 flex gap-2">
                  <button className="btn-ghost flex-1 px-2 text-[11.5px]" onClick={() => setGoalModal({ open: true, edit: g })}>{t('goals.updateProgress')}</button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {tab === 'habits' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {state.habits.length === 0 && <div className="sm:col-span-2"><EmptyState title={t('goals.noHabits')} icon={<Dumbbell size={18} />}
            action={<button className="btn-primary" onClick={() => setHabitModal({ open: true })}><Plus size={15} />{t('goals.addHabit')}</button>} /></div>}
          {state.habits.map(h => {
            const val = h.days[today] || 0
            const done = val >= h.target
            const week = habitWeek(h, today)
            const streak = habitStreak(h, today)
            const best = habitBestStreak(h)
            return (
              <Card key={h.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{h.title}</p>
                    <p className="mt-0.5 text-[10.5px] muted">{val} / {h.target} {h.unit}</p>
                    {h.auto && (
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-accent">
                        <Activity size={10} />{t(h.auto === 'gym' ? 'fitness.autoFromGym' : 'fitness.autoFromFootball')}
                      </p>
                    )}
                  </div>
                  <button onClick={() => update(d => {
                    const habit = d.habits.find(x => x.id === h.id)
                    if (!habit) return
                    habit.days[today] = done ? 0 : habit.target
                  })}
                    className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition-colors',
                      done ? 'border-accent bg-accent text-accentInk' : 'border-line bg-surface2 text-muted')}
                    aria-label={t('goals.checkToday')}>
                    <Check size={16} />
                  </button>
                </div>
                <div className="mt-3">
                  <MiniBars values={week.map(w => w.value)} max={h.target} color={h.color} labels={week.map(w => fmtDate(w.date, lang, { weekday: 'narrow' }))} />
                </div>
                <div className="mt-3 flex items-center justify-between text-[10.5px]">
                  <span className="flex items-center gap-1 muted"><Flame size={11} className={streak > 0 ? 'text-warn' : ''} />{streak} {t('dash.streak')}</span>
                  <span className="muted">{t('goals.best')}: {best}</span>
                  <button className="icon-btn h-6 w-6 hover:text-danger" onClick={async () => {
                    if (await ask(t('common.delete') + '?')) update(d => { d.habits = d.habits.filter(x => x.id !== h.id) })
                  }} aria-label={t('common.delete')}><Trash2 size={12} /></button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <GoalModal open={goalModal.open} edit={goalModal.edit} onClose={() => setGoalModal({ open: false })} />
      <HabitModal open={habitModal.open} edit={habitModal.edit} onClose={() => setHabitModal({ open: false })} />
    </div>
  )
}

function GoalModal({ open, edit, onClose }: { open: boolean; edit?: Goal; onClose: () => void }) {
  const { t, update, notify } = useApp()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<GoalCategory>('financial')
  const [target, setTarget] = useState('')
  const [current, setCurrent] = useState('0')
  const [unit, setUnit] = useState('EGP')
  const [deadline, setDeadline] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(edit?.title || ''); setCategory(edit?.category || 'financial'); setTarget(edit ? String(edit.target) : '')
    setCurrent(edit ? String(edit.current) : '0'); setUnit(edit?.unit || 'EGP'); setDeadline(edit?.deadline || '')
  }, [open, edit])

  const save = () => {
    if (!title.trim()) return
    update(d => {
      if (edit) {
        const g = d.goals.find(x => x.id === edit.id)
        if (g) Object.assign(g, { title: title.trim(), category, target: Number(target) || 0, current: Number(current) || 0, unit, deadline: deadline || undefined })
      } else {
        d.goals.push({ id: uid(), title: title.trim(), category, target: Number(target) || 0, current: Number(current) || 0, unit, deadline: deadline || undefined, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('goals.addGoal')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={title} onChange={e => setTitle(e.target.value)} /></Field>
        <Field label={t('common.category')}>
          <Select value={category} onChange={e => setCategory(e.target.value as GoalCategory)}>
            {(['financial', 'career', 'learning', 'fitness', 'religious'] as GoalCategory[]).map(c => <option key={c} value={c}>{t(('goals.' + c) as never)}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label={t('goals.current')}><Input type="number" value={current} onChange={e => setCurrent(e.target.value)} /></Field>
          <Field label={t('goals.target')}><Input type="number" value={target} onChange={e => setTarget(e.target.value)} /></Field>
          <Field label={t('goals.unit')}><Input value={unit} onChange={e => setUnit(e.target.value)} /></Field>
        </div>
        <Field label={t('goals.deadline')}><Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

function HabitModal({ open, edit, onClose }: { open: boolean; edit?: Habit; onClose: () => void }) {
  const { t, update, notify } = useApp()
  const [title, setTitle] = useState('')
  const [target, setTarget] = useState('1')
  const [unit, setUnit] = useState('times')
  const [color, setColor] = useState('#3DF0A5')
  const [auto, setAuto] = useState<'' | 'gym' | 'football'>('')

  useEffect(() => {
    if (!open) return
    setTitle(edit?.title || ''); setTarget(edit ? String(edit.target) : '1'); setUnit(edit?.unit || 'times')
    setColor(edit?.color || '#3DF0A5'); setAuto(edit?.auto || '')
  }, [open, edit])

  const save = () => {
    if (!title.trim()) return
    update(d => {
      if (edit) {
        const h = d.habits.find(x => x.id === edit.id)
        if (h) Object.assign(h, { title: title.trim(), target: Number(target) || 1, unit, color, auto: auto || undefined })
      } else {
        d.habits.push({ id: uid(), title: title.trim(), icon: 'target', target: Number(target) || 1, unit, color, auto: auto || undefined, days: {}, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('goals.addHabit')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Water — 8 glasses" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('goals.target')}><Input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} /></Field>
          <Field label={t('goals.unit')}><Input value={unit} onChange={e => setUnit(e.target.value)} placeholder="glasses" /></Field>
        </div>
        <Field label={t('goals.autoLog')} hint={t('fitness.autoFromGym') + ' / ' + t('fitness.autoFromFootball')}>
          <Select value={auto} onChange={e => setAuto(e.target.value as '' | 'gym' | 'football')}>
            <option value="">{t('goals.autoNone')}</option>
            <option value="gym">{t('fitness.gym')}</option>
            <option value="football">{t('fitness.football')}</option>
          </Select>
        </Field>
        <Field label={t('common.theme')}>
          <div className="flex gap-2">
            {['#3DF0A5', '#38BDF8', '#A78BFA', '#F59E0B', '#F43F5E', '#22C55E'].map(c => (
              <button key={c} onClick={() => setColor(c)} className={cx('h-8 w-8 rounded-full border-2', color === c ? 'border-fg' : 'border-transparent')} style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  )
}
