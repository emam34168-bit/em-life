import React, { useEffect, useMemo, useState } from 'react'
import { Activity, ChevronDown, Dumbbell, MapPin, Plus, Trash2, Trophy } from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import {
  activityWeeks, exercisePRs, fitnessWeek, FOOTBALL_COLOR, GYM_COLOR, matchTotals, nextFootball,
} from '../lib/derive'
import { sessionSetCount, sessionVolume, syncFitnessHabits } from '../lib/fitnessLog'
import { fmtDate, relativeDay, todayISO, uid } from '../lib/dates'
import { num } from '../lib/format'
import {
  Card, Chip, EmptyState, Field, Input, Modal, PageHead, SectionHead, Segmented, Select, Textarea, cx,
} from '../components/ui'
import { GroupedBars, Ring } from '../components/charts'
import type {
  FootballMatch, ISODate, TemplateExercise, WorkoutExercise, WorkoutSession, WorkoutTemplate,
} from '../types'

const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5] // Saturday → Friday

function dayName(wd: number, lang: 'en' | 'ar', style: 'short' | 'long' = 'short') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: style })
    .format(new Date(2024, 0, 7 + wd))
}

const numStr = (n: number) => (n === 0 ? '' : String(n))

function blankExercise(): WorkoutExercise {
  return { id: uid(), name: '', sets: [{ reps: 0, weight: 0 }] }
}

export default function Fitness() {
  const { state, t, lang, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [tab, setTab] = useState<'gym' | 'football' | 'progress'>('gym')
  const [sessionModal, setSessionModal] = useState<{ open: boolean; edit?: WorkoutSession; templateId?: string }>({ open: false })
  const [templateModal, setTemplateModal] = useState<{ open: boolean; edit?: WorkoutTemplate }>({ open: false })
  const [matchModal, setMatchModal] = useState<{ open: boolean; edit?: FootballMatch }>({ open: false })
  const [slotOpen, setSlotOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    const nw = route.params.get('new')
    if (nw === 'gym') { setSessionModal({ open: true }); navigate('/fitness', { replace: true }) }
    if (nw === 'football') { setMatchModal({ open: true }); navigate('/fitness', { replace: true }) }
    if (nw === 'template') { setTemplateModal({ open: true }); navigate('/fitness', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const week = useMemo(() => fitnessWeek(state, today), [state, today])
  const prs = useMemo(() => exercisePRs(state), [state.workouts])
  const totals = useMemo(() => matchTotals(state), [state.matches])
  const weeks = useMemo(() => activityWeeks(state, 8, today), [state, today])
  const next = useMemo(() => nextFootball(state, today), [state, today])
  const month = today.slice(0, 7)
  const matchesThisMonth = state.matches.filter(m => m.date.slice(0, 7) === month)
  const sessions = [...state.workouts].sort((a, b) => (a.date < b.date ? 1 : -1))
  const matches = [...state.matches].sort((a, b) => (a.date < b.date ? 1 : -1))
  const plan = state.settings.fitness.weeklyPlan || {}

  const setTarget = (value: number) => update(d => { d.settings.fitness.weeklyTarget = value })
  const setPlan = (wd: number, label: string) => update(d => {
    d.settings.fitness.weeklyPlan = { ...d.settings.fitness.weeklyPlan, [String(wd)]: label }
  })

  const removeSession = async (s: WorkoutSession) => {
    if (!(await ask(t('fitness.deleteSession') + '?'))) return
    update(d => {
      d.workouts = d.workouts.filter(x => x.id !== s.id)
      syncFitnessHabits(d, 'gym', s.date)
    })
    notify(t('common.saved'))
  }

  const removeMatch = async (m: FootballMatch) => {
    if (!(await ask(t('fitness.deleteMatch') + '?'))) return
    update(d => {
      d.matches = d.matches.filter(x => x.id !== m.id)
      syncFitnessHabits(d, 'football', m.date)
    })
    notify(t('common.saved'))
  }

  return (
    <div>
      <PageHead title={t('fitness.title')} sub={t('fitness.sub')} action={
        tab === 'football'
          ? <button className="btn-primary" onClick={() => setMatchModal({ open: true })}><Plus size={15} />{t('fitness.logMatch')}</button>
          : <button className="btn-primary" onClick={() => setSessionModal({ open: true })}><Plus size={15} />{t('fitness.logSession')}</button>
      } />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <Ring value={week.pct} size={52} thickness={6} color={GYM_COLOR}
            label={<span className="num text-[11px]">{week.sessions.length}/{week.target}</span>} />
          <div className="min-w-0">
            <p className="label">{t('fitness.sessionsWeek')}</p>
            <p className="mt-0.5 truncate text-[11px] muted">
              {week.sessions.length >= week.target ? t('fitness.targetHit') : t('fitness.sessionsLeft', { n: Math.max(0, week.target - week.sessions.length) })}
            </p>
          </div>
        </Card>
        <Card className="p-4">
          <p className="label">{t('fitness.gymMinutes')}</p>
          <p className="num mt-1 text-[20px] font-bold">{num(week.gymMinutes, lang)}<span className="ms-1 text-[11px] font-medium muted">{t('common.minutes')}</span></p>
          <p className="mt-0.5 text-[11px] muted">{t('fitness.thisWeek')}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('fitness.footballMinutes')}</p>
          <p className="num mt-1 text-[20px] font-bold">{num(week.footballMinutes, lang)}<span className="ms-1 text-[11px] font-medium muted">{t('common.minutes')}</span></p>
          <p className="mt-0.5 text-[11px] muted">{week.matches.length} {t('fitness.matches')}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('fitness.activeMinutes')}</p>
          <p className="num mt-1 text-[20px] font-bold text-accent">{num(week.activeMinutes, lang)}</p>
          <p className="mt-0.5 text-[11px] muted">{t('fitness.thisWeek')}</p>
        </Card>
      </div>

      <Segmented className="mb-4" value={tab} onChange={setTab} options={[
        { value: 'gym', label: t('fitness.gym') },
        { value: 'football', label: t('fitness.football') },
        { value: 'progress', label: t('fitness.progress') },
      ]} />

      {tab === 'gym' && (
        <div className="space-y-4">
          <Card className="p-4">
            <SectionHead title={t('fitness.thisWeek')} sub={`${fmtDate(week.start, lang)} – ${fmtDate(week.end, lang)}`}
              action={<div className="flex items-center gap-2">
                <span className="text-[10.5px] muted">{t('fitness.weeklyTarget')}</span>
                <div className="flex items-center rounded-lg border border-line">
                  <button className="px-2 py-1 text-[12px]" onClick={() => setTarget(Math.max(1, week.target - 1))} aria-label="minus">−</button>
                  <span className="num w-6 text-center text-[12px] font-semibold">{week.target}</span>
                  <button className="px-2 py-1 text-[12px]" onClick={() => setTarget(Math.min(14, week.target + 1))} aria-label="plus">+</button>
                </div>
              </div>} />
            <div className="grid grid-cols-7 gap-1.5">
              {week.days.map(d => (
                <div key={d.date} className={cx('rounded-xl border px-1 py-2 text-center',
                  d.isToday ? 'border-accent/60 bg-accentSoft/25' : 'border-line/60')}>
                  <p className={cx('text-[10px] font-semibold', d.isToday ? 'text-accent' : 'muted')}>{dayName(new Date(d.date + 'T00:00:00').getDay(), lang)}</p>
                  <p className="num mt-0.5 text-[11px]">{Number(d.date.slice(8))}</p>
                  <div className="mt-1.5 flex items-center justify-center gap-1">
                    {d.gym > 0 && <span className="h-1.5 w-1.5 rounded-full" style={{ background: GYM_COLOR }} />}
                    {d.football > 0 && <span className="h-1.5 w-1.5 rounded-full" style={{ background: FOOTBALL_COLOR }} />}
                    {d.gym === 0 && d.football === 0 && <span className="h-1.5 w-1.5 rounded-full bg-line" />}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3 text-[10.5px] muted">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: GYM_COLOR }} />{t('fitness.gymShort')}</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: FOOTBALL_COLOR }} />{t('fitness.footballShort')}</span>
            </div>
          </Card>

          <Card className="p-4">
            <SectionHead title={t('fitness.templates')} action={
              <button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => setTemplateModal({ open: true })}><Plus size={14} />{t('fitness.newTemplate')}</button>
            } />
            {state.templates.length === 0 ? (
              <EmptyState title={t('fitness.noTemplates')} icon={<Dumbbell size={18} />} />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {state.templates.map(tpl => (
                  <div key={tpl.id} className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface2/40 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold">{tpl.name}</p>
                        <p className="mt-0.5 text-[10.5px] muted">{tpl.exercises.length} {t('fitness.exercises')}</p>
                      </div>
                      <button className="icon-btn h-6 w-6 hover:text-danger" aria-label={t('common.delete')}
                        onClick={async () => {
                          if (await ask(t('common.delete') + '?')) update(d => { d.templates = d.templates.filter(x => x.id !== tpl.id) })
                        }}><Trash2 size={12} /></button>
                    </div>
                    <p dir="ltr" className="mt-1.5 truncate text-start text-[10.5px] muted">{tpl.exercises.map(e => e.name).join(' · ') || '—'}</p>
                    <div className="mt-2.5 flex min-w-0 gap-1.5">
                      <button className="btn-primary h-8 min-w-0 flex-1 justify-center px-2 text-[11.5px]"
                        onClick={() => setSessionModal({ open: true, templateId: tpl.id })}><span className="truncate">{t('fitness.startFrom')}</span></button>
                      <button className="btn-ghost h-8 px-2 text-[11.5px]" onClick={() => setTemplateModal({ open: true, edit: tpl })}>{t('common.edit')}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <SectionHead title={t('fitness.weekPlan')} sub={t('fitness.weekPlanHint')} />
            <ul className="divide-y divide-line">
              {DAY_ORDER.map(wd => (
                <li key={wd} className="flex items-center gap-3 py-2">
                  <span className={cx('w-16 shrink-0 text-[11.5px]', wd === new Date(today + 'T00:00:00').getDay() ? 'font-semibold text-accent' : 'muted')}>
                    {dayName(wd, lang, 'long')}
                  </span>
                  <input className="flex-1 rounded-lg border border-line bg-surface2/50 px-2.5 py-1.5 text-[12px] outline-none focus:border-accent/60"
                    value={plan[String(wd)] || ''} placeholder={t('fitness.rest')} onChange={e => setPlan(wd, e.target.value)} />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-4">
            <SectionHead title={t('fitness.sessions')} sub={`${sessions.length} ${t('fitness.totalSessions').toLowerCase()}`} />
            {sessions.length === 0 ? (
              <EmptyState title={t('fitness.noSessions')} icon={<Dumbbell size={18} />}
                action={<button className="btn-primary" onClick={() => setSessionModal({ open: true })}><Plus size={15} />{t('fitness.logSession')}</button>} />
            ) : (
              <ul className="space-y-2">
                {sessions.slice(0, 20).map(s => {
                  const open = expanded === s.id
                  const volume = sessionVolume(s)
                  return (
                    <li key={s.id} className="rounded-xl border border-line">
                      <button className="flex w-full items-center gap-3 px-3 py-2.5 text-start" onClick={() => setExpanded(open ? null : s.id)}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: GYM_COLOR + '1f', color: GYM_COLOR }}><Dumbbell size={15} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium">{s.name || t('fitness.session')}</p>
                          <p className="text-[10.5px] muted">
                            {relativeDay(s.date, lang, today)} · {s.exercises.length} {t('fitness.exercises')} · {sessionSetCount(s)} {t('fitness.sets')}
                            {volume > 0 && <> · {num(volume, lang)} {t('fitness.kg')}</>}
                          </p>
                        </div>
                        <span className="num shrink-0 text-[11.5px] muted">{s.minutes} {t('common.minutes')}</span>
                        <ChevronDown size={14} className={cx('shrink-0 muted transition-transform', open && 'rotate-180')} />
                      </button>
                      {open && (
                        <div className="border-t border-line px-3 py-2.5">
                          {s.start && <p className="mb-2 text-[10.5px] muted">{t('fitness.duration')}: {s.minutes} {t('common.minutes')} · {s.start}</p>}
                          <ul className="space-y-1.5">
                            {s.exercises.map(ex => (
                              <li key={ex.id} className="flex items-baseline justify-between gap-3 text-[11.5px]">
                                <span className="min-w-0 truncate">{ex.name}</span>
                                <span className="num shrink-0 muted">{ex.sets.map(st => `${st.reps}×${st.weight || '—'}`).join(', ')}</span>
                              </li>
                            ))}
                            {s.exercises.length === 0 && <li className="text-[11px] muted">—</li>}
                          </ul>
                          {s.notes && <p className="mt-2 text-[11px] muted">{s.notes}</p>}
                          <div className="mt-2.5 flex gap-2">
                            <button className="btn-ghost h-8 px-2.5 text-[11px]" onClick={() => setSessionModal({ open: true, edit: s })}>{t('common.edit')}</button>
                            <button className="btn-ghost h-8 px-2.5 text-[11px] text-danger" onClick={() => removeSession(s)}>{t('common.delete')}</button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'football' && (
        <div className="space-y-4">
          <Card className="relative overflow-hidden p-4 sm:p-5">
            <div className="pointer-events-none absolute -end-14 -top-16 h-44 w-44 rounded-full opacity-[0.08] blur-2xl" style={{ background: FOOTBALL_COLOR }} />
            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="label">{t('fitness.weeklyGame')}</p>
                {next ? (
                  <>
                    <p className="mt-1 text-[16px] font-bold">
                      {dayName(next.slot.weekday, lang, 'long')}{next.slot.time ? ` · ${next.slot.time}` : ''}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[12px] muted"><MapPin size={12} />{next.slot.location || '—'}{next.slot.playedWith ? ` · ${next.slot.playedWith}` : ''}</p>
                    <p className="mt-2 text-[11.5px]"><span className="text-accent">{t('fitness.nextGame')}:</span> {relativeDay(next.date, lang, today)} · {fmtDate(next.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                  </>
                ) : (
                  <p className="mt-1 text-[12px] muted">{t('fitness.weeklyGameHint')}</p>
                )}
              </div>
              <button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => setSlotOpen(true)}>
                {next ? t('common.edit') : t('fitness.setSlot')}
              </button>
            </div>
            <p className="relative mt-3 text-[10.5px] muted">{t('fitness.weeklyGameHint')}</p>
          </Card>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-4">
              <p className="label">{t('fitness.matches')}</p>
              <p className="num mt-1 text-[20px] font-bold">{matchesThisMonth.length}</p>
              <p className="mt-0.5 text-[11px] muted">{t('common.thisMonth')}</p>
            </Card>
            <Card className="p-4">
              <p className="label">{t('fitness.goals')}</p>
              <p className="num mt-1 text-[20px] font-bold" style={{ color: FOOTBALL_COLOR }}>{matchesThisMonth.reduce((s, m) => s + m.goals, 0)}</p>
              <p className="mt-0.5 text-[11px] muted">{t('common.thisMonth')}</p>
            </Card>
            <Card className="p-4">
              <p className="label">{t('fitness.assists')}</p>
              <p className="num mt-1 text-[20px] font-bold">{matchesThisMonth.reduce((s, m) => s + m.assists, 0)}</p>
              <p className="mt-0.5 text-[11px] muted">{t('common.thisMonth')}</p>
            </Card>
            <Card className="p-4">
              <p className="label">{t('fitness.minutes')}</p>
              <p className="num mt-1 text-[20px] font-bold">{num(totals.minutes, lang)}</p>
              <p className="mt-0.5 text-[11px] muted">{t('fitness.totalSessions').toLowerCase()}: {totals.matches}</p>
            </Card>
          </div>

          <Card className="p-4">
            <SectionHead title={t('fitness.matches')} action={
              <button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => setMatchModal({ open: true })}><Plus size={14} />{t('fitness.logMatch')}</button>
            } />
            {matches.length === 0 ? (
              <EmptyState title={t('fitness.noMatches')} icon={<Activity size={18} />}
                action={<button className="btn-primary" onClick={() => setMatchModal({ open: true })}><Plus size={15} />{t('fitness.logMatch')}</button>} />
            ) : (
              <ul className="divide-y divide-line">
                {matches.slice(0, 20).map(m => (
                  <li key={m.id} className="flex items-center gap-3 py-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: FOOTBALL_COLOR + '1f', color: FOOTBALL_COLOR }}><Activity size={15} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{m.location || t('fitness.match')}</p>
                      <p className="truncate text-[10.5px] muted">
                        {relativeDay(m.date, lang, today)}{m.time ? ` · ${m.time}` : ''} · {m.minutes} {t('common.minutes')}
                        {m.playedWith ? ` · ${m.playedWith}` : ''}
                      </p>
                    </div>
                    {(m.goals > 0 || m.assists > 0) && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {m.goals > 0 && <Chip tone="accent">{m.goals} ⚽</Chip>}
                        {m.assists > 0 && <Chip tone="muted">{m.assists} 🅰</Chip>}
                      </div>
                    )}
                    <button className="icon-btn h-7 w-7" onClick={() => setMatchModal({ open: true, edit: m })} aria-label={t('common.edit')}><ChevronDown size={14} className="-rotate-90 rtl:rotate-90" /></button>
                    <button className="icon-btn h-7 w-7 hover:text-danger" onClick={() => removeMatch(m)} aria-label={t('common.delete')}><Trash2 size={13} /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'progress' && (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <SectionHead title={t('fitness.weekActivity')} sub={`${t('fitness.gymShort')} · ${t('fitness.footballShort')}`} />
            <GroupedBars data={weeks.map(w => ({ a: w.gym, b: w.football }))}
              labels={weeks.map(w => fmtDate(w.start, lang, { day: 'numeric', month: 'short' }))}
              colors={[GYM_COLOR, FOOTBALL_COLOR]} height={150} />
          </Card>

          <Card className="p-4">
            <SectionHead title={t('fitness.personalBests')} sub={`${sessions.length} ${t('fitness.sessions').toLowerCase()}`} />
            {prs.length === 0 ? (
              <EmptyState title={t('fitness.noPrs')} icon={<Trophy size={18} />} />
            ) : (
              <div className="-mx-1 overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-[11.5px]">
                  <thead>
                    <tr className="text-start text-[10px] uppercase tracking-wide muted">
                      <th className="px-1 py-1.5 text-start font-semibold">{t('fitness.exercise')}</th>
                      <th className="px-1 py-1.5 text-end font-semibold">{t('fitness.bestSet')}</th>
                      <th className="px-1 py-1.5 text-end font-semibold">{t('fitness.volume')}</th>
                      <th className="px-1 py-1.5 text-end font-semibold">{t('fitness.sets')}</th>
                      <th className="px-1 py-1.5 text-end font-semibold">{t('fitness.lastDone')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prs.map(p => (
                      <tr key={p.key} className="border-t border-line">
                        <td className="max-w-[140px] truncate px-1 py-2 font-medium">{p.name}</td>
                        <td className="num px-1 py-2 text-end">{p.bestWeight > 0 ? `${num(p.bestWeight, lang)} ${t('fitness.kg')} × ${p.bestReps}` : `${p.bestReps} ${t('fitness.reps')}`}</td>
                        <td className="num px-1 py-2 text-end muted">{num(p.bestVolume, lang)}</td>
                        <td className="num px-1 py-2 text-end muted">{p.sets}</td>
                        <td className="px-1 py-2 text-end muted">{relativeDay(p.lastDate, lang, today)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <SectionHead title={t('fitness.totalSessions')} />
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="num text-[22px] font-bold">{sessions.length}</p>
                <p className="text-[10.5px] muted">{t('fitness.gymShort')}</p>
              </div>
              <div>
                <p className="num text-[22px] font-bold">{matches.length}</p>
                <p className="text-[10.5px] muted">{t('fitness.footballShort')}</p>
              </div>
              <div>
                <p className="num text-[22px] font-bold text-accent">
                  {num(sessions.reduce((s, w) => s + sessionVolume(w), 0), lang)}
                </p>
                <p className="text-[10.5px] muted">{t('fitness.volume')} ({t('fitness.kg')})</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <SessionModal open={sessionModal.open} edit={sessionModal.edit} templateId={sessionModal.templateId}
        onClose={() => setSessionModal({ open: false })} />
      <TemplateModal open={templateModal.open} edit={templateModal.edit} onClose={() => setTemplateModal({ open: false })} />
      <MatchModal open={matchModal.open} edit={matchModal.edit} onClose={() => setMatchModal({ open: false })} />
      <SlotModal open={slotOpen} onClose={() => setSlotOpen(false)} />
    </div>
  )
}

/* ---------------------------------- gym ---------------------------------- */

function SessionModal({ open, edit, templateId, onClose }: {
  open: boolean; edit?: WorkoutSession; templateId?: string; onClose: () => void
}) {
  const { state, t, update, notify, ask } = useApp()
  const [date, setDate] = useState<ISODate>(todayISO())
  const [start, setStart] = useState('')
  const [minutes, setMinutes] = useState('60')
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [tplId, setTplId] = useState('')
  const [exercises, setExercises] = useState<WorkoutExercise[]>([])

  useEffect(() => {
    if (!open) return
    if (edit) {
      setDate(edit.date); setStart(edit.start || ''); setMinutes(String(edit.minutes)); setName(edit.name || '')
      setNotes(edit.notes || ''); setTplId(edit.templateId || '')
      setExercises(edit.exercises.map(e => ({ ...e, sets: e.sets.map(s => ({ ...s })) })))
      return
    }
    const tpl = templateId ? state.templates.find(x => x.id === templateId) : undefined
    setDate(todayISO()); setStart(''); setMinutes('60'); setName(tpl?.name || ''); setNotes(''); setTplId(templateId || '')
    setExercises(tpl
      ? tpl.exercises.map(e => ({ id: uid(), name: e.name, sets: Array.from({ length: Math.max(1, e.sets) }, () => ({ reps: e.reps, weight: e.weight })) }))
      : [blankExercise()])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, edit, templateId])

  const applyTemplate = (id: string) => {
    setTplId(id)
    const tpl = state.templates.find(x => x.id === id)
    if (!tpl) return
    setName(tpl.name)
    setExercises(tpl.exercises.map(e => ({ id: uid(), name: e.name, sets: Array.from({ length: Math.max(1, e.sets) }, () => ({ reps: e.reps, weight: e.weight })) })))
  }

  const patch = (id: string, next: Partial<WorkoutExercise>) =>
    setExercises(list => list.map(e => (e.id === id ? { ...e, ...next } : e)))

  const save = () => {
    const clean: WorkoutExercise[] = exercises
      .map(e => ({ ...e, name: e.name.trim(), sets: e.sets.filter(s => s.reps > 0 || s.weight > 0) }))
      .filter(e => e.name.length > 0)
    update(d => {
      const body = {
        date, start: start || undefined, minutes: Number(minutes) || 0,
        name: name.trim() || undefined, notes: notes.trim() || undefined,
        templateId: tplId || undefined, exercises: clean,
      }
      if (edit) {
        const w = d.workouts.find(x => x.id === edit.id)
        if (w) Object.assign(w, body)
      } else {
        d.workouts.push({ id: uid(), createdAt: new Date().toISOString(), ...body })
      }
      syncFitnessHabits(d, 'gym', date)
      if (edit && edit.date !== date) syncFitnessHabits(d, 'gym', edit.date)
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('fitness.logSession')} wide
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={async () => {
          if (await ask(t('fitness.deleteSession') + '?')) {
            update(d => { d.workouts = d.workouts.filter(x => x.id !== edit.id); syncFitnessHabits(d, 'gym', edit.date) })
            onClose()
          }
        }}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Field label={t('common.date')}><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
          <Field label={t('fitness.duration')}><Input type="number" min="0" value={minutes} onChange={e => setMinutes(e.target.value)} /></Field>
          <Field label={t('fitness.sessionName')} className="col-span-2">
            <Input value={name} onChange={e => setName(e.target.value)} placeholder={t('fitness.sessionNameHint')} />
          </Field>
        </div>

        {state.templates.length > 0 && (
          <Field label={t('fitness.startFrom')}>
            <Select value={tplId} onChange={e => applyTemplate(e.target.value)}>
              <option value="">—</option>
              {state.templates.map(tpl => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
            </Select>
          </Field>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold muted">{t('fitness.exercises')}</span>
            <button className="btn-ghost h-7 px-2 text-[11px]" onClick={() => setExercises(list => [...list, blankExercise()])}>
              <Plus size={12} />{t('fitness.addExercise')}
            </button>
          </div>
          <div className="space-y-2">
            {exercises.map((ex, i) => (
              <div key={ex.id} className="rounded-xl border border-line bg-surface2/40 p-2.5">
                <div className="flex items-center gap-1.5">
                  <input value={ex.name} onChange={e => patch(ex.id, { name: e.target.value })}
                    placeholder={`${t('fitness.exerciseName')} ${i + 1}`}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] outline-none focus:border-accent/60" />
                  <button className="icon-btn h-7 w-7 hover:text-danger" aria-label={t('common.delete')}
                    onClick={() => setExercises(list => list.filter(x => x.id !== ex.id))}><Trash2 size={13} /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {ex.sets.map((st, si) => (
                    <div key={si} className="flex items-center gap-1 rounded-lg border border-line bg-surface px-1.5 py-1">
                      <input type="number" min="0" value={numStr(st.reps)} aria-label={`${t('fitness.reps')} ${si + 1}`}
                        onChange={e => patch(ex.id, { sets: ex.sets.map((x, xi) => xi === si ? { ...x, reps: Number(e.target.value) || 0 } : x) })}
                        className="num w-9 bg-transparent text-center text-[12px] outline-none" placeholder="0" />
                      <span className="text-[10px] muted">×</span>
                      <input type="number" min="0" step="0.5" value={numStr(st.weight)} aria-label={`${t('fitness.weight')} ${si + 1}`}
                        onChange={e => patch(ex.id, { sets: ex.sets.map((x, xi) => xi === si ? { ...x, weight: Number(e.target.value) || 0 } : x) })}
                        className="num w-11 bg-transparent text-center text-[12px] outline-none" placeholder={t('fitness.kg')} />
                    </div>
                  ))}
                  <button className="icon-btn h-7 w-7" aria-label={t('fitness.addSet')}
                    onClick={() => patch(ex.id, { sets: [...ex.sets, ex.sets[ex.sets.length - 1] || { reps: 0, weight: 0 }] })}>
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Field label={t('common.notes')}>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder={t('fitness.notesPlaceholder')} />
        </Field>
      </div>
    </Modal>
  )
}

function TemplateModal({ open, edit, onClose }: { open: boolean; edit?: WorkoutTemplate; onClose: () => void }) {
  const { t, update, notify, ask } = useApp()
  const [name, setName] = useState('')
  const [exercises, setExercises] = useState<TemplateExercise[]>([])

  useEffect(() => {
    if (!open) return
    setName(edit?.name || '')
    setExercises(edit ? edit.exercises.map(e => ({ ...e })) : [{ id: uid(), name: '', sets: 3, reps: 10, weight: 0 }])
  }, [open, edit])

  const patch = (id: string, next: Partial<TemplateExercise>) =>
    setExercises(list => list.map(e => (e.id === id ? { ...e, ...next } : e)))

  const save = () => {
    if (!name.trim()) return
    const clean = exercises.filter(e => e.name.trim()).map(e => ({ ...e, name: e.name.trim() }))
    update(d => {
      if (edit) {
        const tpl = d.templates.find(x => x.id === edit.id)
        if (tpl) Object.assign(tpl, { name: name.trim(), exercises: clean })
      } else {
        d.templates.push({ id: uid(), name: name.trim(), exercises: clean, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('fitness.newTemplate')} wide
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={async () => {
          if (await ask(t('common.delete') + '?')) { update(d => { d.templates = d.templates.filter(x => x.id !== edit.id) }); onClose() }
        }}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} placeholder="Push day" /></Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold muted">{t('fitness.exercises')}</span>
            <button className="btn-ghost h-7 px-2 text-[11px]"
              onClick={() => setExercises(list => [...list, { id: uid(), name: '', sets: 3, reps: 10, weight: 0 }])}>
              <Plus size={12} />{t('fitness.addExercise')}
            </button>
          </div>
          <div className="space-y-2">
            {exercises.map((ex, i) => (
              <div key={ex.id} className="rounded-xl border border-line bg-surface2/40 p-2.5">
                <div className="flex items-center gap-1.5">
                  <input value={ex.name} onChange={e => patch(ex.id, { name: e.target.value })}
                    placeholder={`${t('fitness.exerciseName')} ${i + 1}`}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] outline-none focus:border-accent/60" />
                  <button className="icon-btn h-7 w-7 hover:text-danger" aria-label={t('common.delete')}
                    onClick={() => setExercises(list => list.filter(x => x.id !== ex.id))}><Trash2 size={13} /></button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <label className="text-[10px] muted">{t('fitness.sets')}
                    <Input type="number" min="1" value={String(ex.sets)} onChange={e => patch(ex.id, { sets: Number(e.target.value) || 1 })} />
                  </label>
                  <label className="text-[10px] muted">{t('fitness.reps')}
                    <Input type="number" min="1" value={String(ex.reps)} onChange={e => patch(ex.id, { reps: Number(e.target.value) || 1 })} />
                  </label>
                  <label className="text-[10px] muted">{t('fitness.weight')} ({t('fitness.kg')})
                    <Input type="number" min="0" step="0.5" value={numStr(ex.weight)} onChange={e => patch(ex.id, { weight: Number(e.target.value) || 0 })} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* -------------------------------- football -------------------------------- */

function MatchModal({ open, edit, onClose }: { open: boolean; edit?: FootballMatch; onClose: () => void }) {
  const { state, t, update, notify, ask } = useApp()
  const slot = state.settings.fitness.football
  const [date, setDate] = useState<ISODate>(todayISO())
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [minutes, setMinutes] = useState('90')
  const [playedWith, setPlayedWith] = useState('')
  const [goals, setGoals] = useState('')
  const [assists, setAssists] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setDate(edit?.date || todayISO()); setTime(edit?.time || slot?.time || '')
    setLocation(edit?.location || slot?.location || ''); setMinutes(String(edit?.minutes ?? 90))
    setPlayedWith(edit?.playedWith || slot?.playedWith || '')
    setGoals(edit ? String(edit.goals) : ''); setAssists(edit ? String(edit.assists) : '')
    setNotes(edit?.notes || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, edit])

  const save = () => {
    update(d => {
      const body = {
        date, time: time || undefined, location: location.trim(), minutes: Number(minutes) || 0,
        playedWith: playedWith.trim() || undefined, goals: Number(goals) || 0, assists: Number(assists) || 0,
        notes: notes.trim() || undefined,
      }
      if (edit) {
        const m = d.matches.find(x => x.id === edit.id)
        if (m) Object.assign(m, body)
      } else {
        d.matches.push({ id: uid(), createdAt: new Date().toISOString(), ...body })
      }
      syncFitnessHabits(d, 'football', date)
      if (edit && edit.date !== date) syncFitnessHabits(d, 'football', edit.date)
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('fitness.logMatch')}
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={async () => {
          if (await ask(t('fitness.deleteMatch') + '?')) {
            update(d => { d.matches = d.matches.filter(x => x.id !== edit.id); syncFitnessHabits(d, 'football', edit.date) })
            onClose()
          }
        }}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <Field label={t('common.date')}><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
          <Field label={t('fitness.duration')}><Input type="number" min="0" value={minutes} onChange={e => setMinutes(e.target.value)} /></Field>
          <Field label={t('fitness.time')}><Input type="time" value={time} onChange={e => setTime(e.target.value)} /></Field>
        </div>
        <Field label={t('fitness.location')}><Input value={location} onChange={e => setLocation(e.target.value)} placeholder="Location" /></Field>
        <Field label={t('fitness.playedWith')} hint={t('fitness.playedWithHint')}>
          <Input value={playedWith} onChange={e => setPlayedWith(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t('fitness.goals')}><Input type="number" min="0" value={goals} onChange={e => setGoals(e.target.value)} placeholder="0" /></Field>
          <Field label={t('fitness.assists')}><Input type="number" min="0" value={assists} onChange={e => setAssists(e.target.value)} placeholder="0" /></Field>
        </div>
        <Field label={t('common.notes')}><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></Field>
      </div>
    </Modal>
  )
}

function SlotModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, lang, update, notify } = useApp()
  const slot = state.settings.fitness.football
  const [weekday, setWeekday] = useState(4)
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [playedWith, setPlayedWith] = useState('')

  useEffect(() => {
    if (!open) return
    setWeekday(slot?.weekday ?? 4); setTime(slot?.time || '')
    setLocation(slot?.location || ''); setPlayedWith(slot?.playedWith || '')
  }, [open, slot])

  const save = () => {
    update(d => { d.settings.fitness.football = { weekday, time, location: location.trim(), playedWith: playedWith.trim() || undefined } })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('fitness.weeklyGame')}
      footer={<>
        {slot && <button className="btn-danger me-auto" onClick={() => {
          update(d => { d.settings.fitness.football = null }); onClose()
        }}><Trash2 size={14} />{t('fitness.clearSlot')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('common.day')}>
          <Select value={String(weekday)} onChange={e => setWeekday(Number(e.target.value))}>
            {DAY_ORDER.map(wd => <option key={wd} value={wd}>{dayName(wd, lang, 'long')}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t('fitness.time')}><Input type="time" value={time} onChange={e => setTime(e.target.value)} /></Field>
          <Field label={t('fitness.location')}><Input value={location} onChange={e => setLocation(e.target.value)} placeholder="Location" /></Field>
        </div>
        <Field label={t('fitness.playedWith')} hint={t('fitness.playedWithHint')}>
          <Input value={playedWith} onChange={e => setPlayedWith(e.target.value)} />
        </Field>
        <p className="text-[11px] muted">{t('fitness.weeklyGameHint')}</p>
      </div>
    </Modal>
  )
}
