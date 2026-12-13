import React, { useEffect, useMemo, useState } from 'react'
import {
  AlarmClock, CalendarDays, CheckCircle2, Clock3, Coffee, Home, LogIn, LogOut, Palmtree,
  Plus, Settings2, Stethoscope, Trash2, TrendingUp,
} from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { attendanceStats, leaveStats } from '../lib/derive'
import { addDays, diffDays, fmtDate, hhmmToMinutes, minutesToHHMM, monthKey, nowInTz, todayISO, uid, weekday } from '../lib/dates'
import { egyptHolidays } from '../lib/hijri'
import { Card, Chip, EmptyState, Field, Input, Modal, PageHead, Progress, SectionHead, Segmented, Select, Textarea, cx } from '../components/ui'
import { Ring } from '../components/charts'
import type { AttendanceDay, Leave, LeaveType } from '../types'

const LEAVE_LABEL: Record<LeaveType, string> = { annual: 'att.annual', sick: 'att.sick', casual: 'att.casual', unpaid: 'att.unpaid', wfh: 'att.wfh' }

export default function Attendance() {
  const { state, t, lang, money, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [month, setMonth] = useState(monthKey(today))
  const [leaveModal, setLeaveModal] = useState(false)
  const [policyModal, setPolicyModal] = useState(false)

  useEffect(() => {
    if (route.params.get('new') === 'leave') { setLeaveModal(true); navigate('/attendance', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const stats = useMemo(() => attendanceStats(state, month, today), [state, month, today])
  const leave = leaveStats(state, today)
  const w = state.settings.work
  const todayRec = state.attendance.find(a => a.date === today)
  const tz = nowInTz(new Date())
  const nowTime = `${String(tz.h).padStart(2, '0')}:${String(tz.min).padStart(2, '0')}`

  const checkIn = () => update(d => {
    const rec = d.attendance.find(a => a.date === today)
    if (rec) rec.checkIn = nowTime
    else d.attendance.push({ id: uid(), date: today, checkIn: nowTime, type: 'office' })
  })
  const checkOut = () => update(d => {
    const rec = d.attendance.find(a => a.date === today)
    if (rec) rec.checkOut = nowTime
    else d.attendance.push({ id: uid(), date: today, checkIn: w.start, checkOut: nowTime, type: 'office' })
  })

  const todayMinutes = todayRec?.checkIn && todayRec?.checkOut
    ? Math.max(0, hhmmToMinutes(todayRec.checkOut) - hhmmToMinutes(todayRec.checkIn))
    : todayRec?.checkIn ? Math.max(0, hhmmToMinutes(nowTime) - hhmmToMinutes(todayRec.checkIn)) : 0

  const markDay = (date: string, type: AttendanceDay['type']) => update(d => {
    const rec = d.attendance.find(a => a.date === date)
    if (rec) rec.type = type
    else d.attendance.push({ id: uid(), date, type })
  })

  const removeLeave = async (l: Leave) => {
    if (await ask(t('common.delete') + '?')) {
      update(d => { d.leaves = d.leaves.filter(x => x.id !== l.id) })
    }
  }

  return (
    <div>
      <PageHead title={t('att.title')} sub={t('att.sub')} action={
        <>
          <button className="btn-ghost" onClick={() => setPolicyModal(true)}><Settings2 size={15} />{t('att.policy')}</button>
          <button className="btn-primary" onClick={() => setLeaveModal(true)}><Plus size={15} />{t('att.requestLeave')}</button>
        </>
      } />

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="label">{t('common.today')} · {fmtDate(today, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              <p className="num mt-1 text-[28px] font-bold leading-none">
                {Math.floor(todayMinutes / 60)}<span className="text-[15px] muted">h</span> {todayMinutes % 60}<span className="text-[15px] muted">m</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] muted">
                {todayRec?.checkIn
                  ? <Chip tone="good"><LogIn size={11} />{t('att.checkedInAt')} {todayRec.checkIn}</Chip>
                  : <Chip tone="muted">{t('att.checkIn')} —</Chip>}
                {todayRec?.checkOut && <Chip tone="accent"><LogOut size={11} />{todayRec.checkOut}</Chip>}
                <span>{t('att.workStart')} {w.start} · {t('att.workEnd')} {w.end}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={checkIn} disabled={!!todayRec?.checkIn}><LogIn size={15} />{t('att.checkIn')}</button>
              <button className="btn-ghost" onClick={checkOut} disabled={!todayRec?.checkIn || !!todayRec?.checkOut}><LogOut size={15} />{t('att.checkOut')}</button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div><p className="label">{t('att.present')}</p><p className="num mt-1 text-[16px] font-bold">{stats.present}</p></div>
            <div><p className="label">{t('att.absent')}</p><p className="num mt-1 text-[16px] font-bold">{stats.absent}</p></div>
            <div><p className="label">{t('att.late')}</p><p className="num mt-1 text-[16px] font-bold text-warn">{stats.lateCount}</p></div>
            <div><p className="label">{t('att.overtime')}</p><p className="num mt-1 text-[16px] font-bold text-good">{Math.round(stats.totalOvertime / 6) / 10}h</p></div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="label">{t('att.leaveBalance')}</p>
            <Palmtree size={16} className="muted" />
          </div>
          <div className="mt-3 flex items-center gap-4">
            <Ring value={leave.allowance ? (leave.remaining / leave.allowance) * 100 : 0} size={78} thickness={8}
              label={`${leave.remaining}`} sub={t('common.days')} />
            <div className="space-y-1 text-[11.5px]">
              <p className="flex justify-between gap-4"><span className="muted">{t('att.annualAllowance')}</span><span className="num font-semibold">{leave.allowance}</span></p>
              <p className="flex justify-between gap-4"><span className="muted">{t('att.used')}</span><span className="num font-semibold">{leave.used}</span></p>
              <p className="flex justify-between gap-4"><span className="muted">{t('att.remaining')}</span><span className="num font-semibold text-accent">{leave.remaining}</span></p>
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-surface2/60 px-3 py-2">
            <p className="label">{t('att.deduction')}</p>
            <p className="num mt-0.5 text-[15px] font-bold text-danger">{money(Math.round(stats.deduction))}</p>
            <p className="mt-0.5 text-[10px] muted">{t('att.deductionHint')}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold">{t('att.report')}</p>
              <p className="text-[10.5px] muted">{fmtDate(month + '-01', lang, { month: 'long', year: 'numeric' })} · {stats.workingDaysInMonth} {t('att.workingDays').toLowerCase()}</p>
            </div>
            <div className="flex items-center gap-1">
              <button className="icon-btn" onClick={() => setMonth(monthKey(addDays(month + '-01', -1)))}>‹</button>
              <button className="icon-btn" onClick={() => setMonth(monthKey(addDays(month + '-28', 32)))}>›</button>
            </div>
          </div>
          {stats.days.length === 0 ? <div className="p-4"><EmptyState title={t('att.noRecords')} /></div> : (
            <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
              <table className="w-full min-w-[420px] text-[11.5px]">
                <thead className="sticky top-0 bg-surface2/90 backdrop-blur">
                  <tr className="text-start muted">
                    <th className="px-4 py-2 text-start font-medium">{t('common.date')}</th>
                    <th className="px-2 py-2 text-start font-medium">{t('att.checkIn')}</th>
                    <th className="px-2 py-2 text-start font-medium">{t('att.checkOut')}</th>
                    <th className="px-2 py-2 text-end font-medium">{t('att.workHours')}</th>
                    <th className="px-4 py-2 text-end font-medium">{t('att.late')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...stats.days].reverse().map(d => (
                    <tr key={d.date} className={cx(!d.isWorkday && 'opacity-60')}>
                      <td className="px-4 py-1.5">
                        <span className="flex items-center gap-1.5">
                          {fmtDate(d.date, lang, { weekday: 'short', day: 'numeric' })}
                          {d.holiday && <Chip tone="danger">{t('att.holiday')}</Chip>}
                          {d.leaveType && <Chip tone="accent">{t(LEAVE_LABEL[d.leaveType as LeaveType] as never)}</Chip>}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 num">{d.checkIn || '—'}</td>
                      <td className="px-2 py-1.5 num">{d.checkOut || '—'}</td>
                      <td className="px-2 py-1.5 num text-end">{d.minutes ? `${Math.floor(d.minutes / 60)}h ${d.minutes % 60}m` : '—'}</td>
                      <td className={cx('px-4 py-1.5 num text-end', d.lateMinutes > 0 && 'text-warn')}>{d.lateMinutes ? `${d.lateMinutes}m` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <SectionHead title={t('att.history')} />
            {state.leaves.length === 0 ? <p className="py-2 text-[12px] muted">{t('common.empty')}</p> : (
              <ul className="space-y-2">
                {[...state.leaves].sort((a, b) => (a.from < b.from ? 1 : -1)).map(l => (
                  <li key={l.id} className="flex items-center gap-2 rounded-xl bg-surface2/50 px-2.5 py-2">
                    <span className={cx('grid h-7 w-7 place-items-center rounded-lg',
                      l.type === 'sick' ? 'bg-danger/15 text-danger' : l.type === 'unpaid' ? 'bg-warn/15 text-warn' : 'bg-accentSoft text-accent')}>
                      {l.type === 'sick' ? <Stethoscope size={13} /> : l.type === 'wfh' ? <Home size={13} /> : <Coffee size={13} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium">{t(LEAVE_LABEL[l.type] as never)} · {l.days} {t('common.days')}</p>
                      <p className="text-[10px] muted">{fmtDate(l.from, lang)} → {fmtDate(l.to, lang)}{l.note ? ` · ${l.note}` : ''}</p>
                    </div>
                    <button className="icon-btn h-7 w-7 hover:text-danger" onClick={() => removeLeave(l)} aria-label={t('common.delete')}><Trash2 size={12} /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <SectionHead title={t('att.holidays')} sub={String(new Date(today).getFullYear())} />
            <ul className="space-y-1.5">
              {egyptHolidays(Number(today.slice(0, 4))).map(h => (
                <li key={h.date} className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="flex items-center gap-2"><CalendarDays size={11} className="muted" />{lang === 'ar' ? h.nameAr : h.nameEn}</span>
                  <span className="num shrink-0 muted">{fmtDate(h.date, lang, { day: 'numeric', month: 'short' })}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <LeaveModal open={leaveModal} onClose={() => setLeaveModal(false)} />
      <PolicyModal open={policyModal} onClose={() => setPolicyModal(false)} />
    </div>
  )
}

function LeaveModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, update, notify, money } = useApp()
  const [type, setType] = useState<LeaveType>('annual')
  const [from, setFrom] = useState(todayISO())
  const [to, setTo] = useState(todayISO())
  const [note, setNote] = useState('')
  const days = Math.max(1, diffDays(to, from) + 1)

  useEffect(() => { if (open) { setType('annual'); setFrom(todayISO()); setTo(todayISO()); setNote('') } }, [open])

  const save = () => {
    update(d => {
      d.leaves.push({ id: uid(), type, from, to, days, note, createdAt: new Date().toISOString() })
      if (type !== 'wfh') {
        let cursor = from
        let guard = 0
        while (cursor <= to && guard < 60) {
          const rec = d.attendance.find(a => a.date === cursor)
          if (rec) rec.type = 'leave'
          else d.attendance.push({ id: uid(), date: cursor, type: 'leave' })
          cursor = addDays(cursor, 1)
          guard++
        }
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('att.requestLeave')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('att.leaveType')}>
          <Select value={type} onChange={e => setType(e.target.value as LeaveType)}>
            {(['annual', 'sick', 'casual', 'unpaid', 'wfh'] as LeaveType[]).map(k => <option key={k} value={k}>{t(LEAVE_LABEL[k] as never)}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('att.from')}><Input type="date" value={from} onChange={e => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value) }} /></Field>
          <Field label={t('att.to')}><Input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} /></Field>
        </div>
        <div className="rounded-xl bg-surface2/60 px-3 py-2 text-[12px]">
          <span className="muted">{days} {t('common.days')}</span>
          {type === 'annual' && <span className="ms-2 text-accent">{t('att.remaining')}: {state.settings.work.annualLeave - state.leaves.filter(l => l.type === 'annual').reduce((s, l) => s + l.days, 0)}</span>}
        </div>
        <Field label={t('common.notes')}><Textarea value={note} onChange={e => setNote(e.target.value)} rows={2} /></Field>
      </div>
    </Modal>
  )
}

function PolicyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const [start, setStart] = useState(state.settings.work.start)
  const [end, setEnd] = useState(state.settings.work.end)
  const [days, setDays] = useState<number[]>(state.settings.work.days)
  const [allowance, setAllowance] = useState(String(state.settings.work.annualLeave))
  const [salary, setSalary] = useState(String(state.settings.work.salary))
  const [grace, setGrace] = useState(String(state.settings.work.graceMinutes))
  const [dailyHours, setDailyHours] = useState(String(state.settings.work.dailyHours))

  useEffect(() => {
    if (!open) return
    setStart(state.settings.work.start); setEnd(state.settings.work.end); setDays(state.settings.work.days)
    setAllowance(String(state.settings.work.annualLeave)); setSalary(String(state.settings.work.salary))
    setGrace(String(state.settings.work.graceMinutes)); setDailyHours(String(state.settings.work.dailyHours))
  }, [open, state.settings.work])

  const save = () => {
    update(d => {
      d.settings.work = {
        ...d.settings.work, start, end, days, annualLeave: Number(allowance) || 0,
        salary: Number(salary) || 0, graceMinutes: Number(grace) || 0, dailyHours: Number(dailyHours) || 8,
        weekend: [0, 1, 2, 3, 4, 5, 6].filter(x => !days.includes(x)),
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <Modal open={open} onClose={onClose} title={t('att.policy')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('att.workStart')}><Input type="time" value={start} onChange={e => setStart(e.target.value)} /></Field>
          <Field label={t('att.workEnd')}><Input type="time" value={end} onChange={e => setEnd(e.target.value)} /></Field>
        </div>
        <Field label={t('att.workingDays')}>
          <div className="flex flex-wrap gap-1.5">
            {wd.map((d, i) => (
              <button key={d} onClick={() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i])}
                className={cx('rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold', days.includes(i) ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>
                {d}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('att.annualAllowance')}><Input type="number" value={allowance} onChange={e => setAllowance(e.target.value)} /></Field>
          <Field label={t('att.salary')}><Input type="number" value={salary} onChange={e => setSalary(e.target.value)} /></Field>
          <Field label={t('att.grace')}><Input type="number" value={grace} onChange={e => setGrace(e.target.value)} /></Field>
          <Field label={t('att.dailyHours')}><Input type="number" value={dailyHours} onChange={e => setDailyHours(e.target.value)} /></Field>
        </div>
      </div>
    </Modal>
  )
}
