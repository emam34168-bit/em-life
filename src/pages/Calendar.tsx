import React, { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { CAL_COLORS, calendarItems, type CalItem, type CalKind } from '../lib/derive'
import { addDays, addMonths, fmtDate, monthKey, startOfWeek, todayISO, uid, weekday } from '../lib/dates'
import { hijriLabel } from '../lib/hijri'
import { Card, Chip, EmptyState, Field, Input, Modal, PageHead, SectionHead, Segmented, Select, Textarea, Toggle, cx } from '../components/ui'
import type { CalEvent } from '../types'

const KINDS: CalKind[] = ['task', 'project', 'bill', 'leave', 'event', 'gym', 'football', 'prayer', 'islamic', 'holiday']

const CAL_KEY: Record<CalKind, string> = {
  task: 'cal.tasks', project: 'cal.projects', bill: 'cal.bills', leave: 'cal.leave',
  event: 'cal.events', prayer: 'cal.prayers', islamic: 'cal.islamic', holiday: 'cal.holidays',
  gym: 'cal.gym', football: 'cal.football',
}

export default function Calendar() {
  const { state, t, lang, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [view, setView] = useState<'month' | 'week' | 'day' | 'agenda'>('month')
  const [cursor, setCursor] = useState(today)
  const [sources, setSources] = useState<Record<CalKind, boolean>>({
    task: true, project: true, bill: true, leave: true, event: true,
    gym: true, football: true, prayer: false, islamic: true, holiday: true,
  })
  const [modal, setModal] = useState<{ open: boolean; edit?: CalEvent; date?: string }>({ open: false })

  useEffect(() => {
    if (route.params.get('new') === 'event') { setModal({ open: true, date: today }); navigate('/calendar', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const { from, to } = useMemo(() => {
    if (view === 'month') {
      const first = cursor.slice(0, 7) + '-01'
      const start = startOfWeek(first, 1)
      return { from: start, to: addDays(start, 41) }
    }
    if (view === 'week') {
      const start = startOfWeek(cursor, 1)
      return { from: start, to: addDays(start, 6) }
    }
    if (view === 'day') return { from: cursor, to: cursor }
    return { from: cursor, to: addDays(cursor, 30) }
  }, [view, cursor])

  const items = useMemo(() => calendarItems(state, from, to, sources, today), [state, from, to, sources, today])
  const byDate = useMemo(() => {
    const map = new Map<string, CalItem[]>()
    for (const i of items) map.set(i.date, [...(map.get(i.date) || []), i])
    return map
  }, [items])

  const shift = (dir: number) => {
    if (view === 'month') setCursor(addMonths(cursor, dir))
    else if (view === 'week') setCursor(addDays(cursor, dir * 7))
    else if (view === 'day') setCursor(addDays(cursor, dir))
    else setCursor(addDays(cursor, dir * 30))
  }

  const title = view === 'month' ? fmtDate(cursor, lang, { month: 'long', year: 'numeric' })
    : view === 'week' ? `${fmtDate(from, lang, { day: 'numeric', month: 'short' })} – ${fmtDate(to, lang, { day: 'numeric', month: 'short' })}`
    : view === 'day' ? fmtDate(cursor, lang, { weekday: 'long', day: 'numeric', month: 'long' })
    : `${fmtDate(from, lang, { day: 'numeric', month: 'short' })} – ${fmtDate(to, lang, { day: 'numeric', month: 'short' })}`

  const labelFor = (i: CalItem) => {
    if (i.kind === 'task' || i.kind === 'project' || i.kind === 'bill') return i.title
    if (i.kind === 'prayer') return t(('deen.' + i.title) as never)
    if (i.kind === 'leave') return `${t('cal.leave')}: ${t(('att.' + i.meta) as never)}`
    if (i.kind === 'islamic') return lang === 'ar' ? (i.meta || i.title) : i.title
    if (i.kind === 'holiday') return lang === 'ar' ? (i.meta || i.title) : i.title
    if (i.kind === 'gym') return i.title ? `${t('fitness.gym')} · ${i.title}` : t('fitness.gym')
    if (i.kind === 'football') return i.title ? `${t('fitness.football')} · ${i.title}` : t('fitness.football')
    return i.title
  }

  const wdNames = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }).format(new Date(2024, 0, 1 + i)))

  return (
    <div>
      <PageHead title={t('cal.title')} sub={t('cal.sub')} action={
        <button className="btn-primary" onClick={() => setModal({ open: true, date: cursor })}><Plus size={15} />{t('cal.addEvent')}</button>
      } />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="previous"><ChevronLeft size={17} className="rtl:rotate-180" /></button>
          <button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => setCursor(today)}>{t('common.today')}</button>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="next"><ChevronRight size={17} className="rtl:rotate-180" /></button>
          <p className="ms-2 text-[13px] font-semibold">{title}</p>
        </div>
        <Segmented value={view} onChange={setView} options={[
          { value: 'month', label: t('cal.month') }, { value: 'week', label: t('cal.week') },
          { value: 'day', label: t('cal.day') }, { value: 'agenda', label: t('cal.agenda') },
        ]} />
      </div>

      <Card className="mb-3 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="me-1 text-[10.5px] font-semibold muted">{t('cal.sources')}:</span>
          {KINDS.map(k => (
            <button key={k} onClick={() => setSources({ ...sources, [k]: !sources[k] })}
              className={cx('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10.5px] font-medium transition-colors',
                sources[k] ? 'bg-surface2 text-fg' : 'text-muted line-through opacity-60')}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: CAL_COLORS[k] }} />
              {t(CAL_KEY[k] as never)}
            </button>
          ))}
        </div>
      </Card>

      {view === 'month' && (
        <Card className="overflow-hidden p-2 sm:p-3">
          <div className="grid grid-cols-7 gap-1">
            {wdNames.map(d => <div key={d} className="py-1 text-center text-[9.5px] font-semibold muted">{d}</div>)}
            {Array.from({ length: 42 }, (_, i) => addDays(from, i)).map(date => {
              const dayItems = byDate.get(date) || []
              const inMonth = date.slice(0, 7) === cursor.slice(0, 7)
              return (
                <button key={date} onClick={() => { setCursor(date); setView('day') }}
                  className={cx('min-h-[74px] rounded-lg border p-1 text-start transition-colors sm:min-h-[92px]',
                    date === today ? 'border-accent/60 bg-accentSoft/30' : 'border-line/60 hover:border-accent/30',
                    !inMonth && 'opacity-45')}>
                  <div className="flex items-center justify-between">
                    <span className={cx('text-[10.5px]', date === today ? 'font-bold text-accent' : 'muted')}>{Number(date.slice(8))}</span>
                    {dayItems.length > 0 && <span className="num text-[8.5px] muted">{dayItems.length}</span>}
                  </div>
                  <div className="mt-0.5 space-y-0.5">
                    {dayItems.slice(0, 3).map(it => (
                      <span key={it.id} className="block truncate rounded px-1 py-[1px] text-[8.5px] leading-tight"
                        style={{ background: CAL_COLORS[it.kind] + '1f', color: CAL_COLORS[it.kind] }}>
                        {labelFor(it)}
                      </span>
                    ))}
                    {dayItems.length > 3 && <span className="text-[8px] muted">+{dayItems.length - 3}</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {view === 'week' && (
        <div className="grid gap-2 sm:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map(date => (
            <Card key={date} className={cx('p-2.5', date === today && 'border-accent/50')}>
              <p className={cx('mb-1.5 text-[11px] font-semibold', date === today && 'text-accent')}>
                {fmtDate(date, lang, { weekday: 'short', day: 'numeric' })}
              </p>
              <div className="space-y-1">
                {(byDate.get(date) || []).map(it => (
                  <button key={it.id} onClick={() => it.kind === 'event' && openEvent(it)}
                    className="block w-full truncate rounded px-1.5 py-1 text-start text-[10px]"
                    style={{ background: CAL_COLORS[it.kind] + '1a', color: CAL_COLORS[it.kind] }}>
                    {it.time && <span className="num me-1 opacity-70">{it.time}</span>}{labelFor(it)}
                  </button>
                ))}
                {!(byDate.get(date) || []).length && <p className="py-2 text-[9.5px] muted">—</p>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {view === 'day' && (
        <div className="grid gap-3 lg:grid-cols-3">
          <Card className="p-4 lg:col-span-2">
            <SectionHead title={fmtDate(cursor, lang, { weekday: 'long', day: 'numeric', month: 'long' })} sub={hijriLabel(cursor, lang, state.settings.hijriOffset)} />
            {(byDate.get(cursor) || []).length === 0 ? <EmptyState title={t('cal.noEvents')} icon={<CalendarDays size={18} />}
              action={<button className="btn-primary" onClick={() => setModal({ open: true, date: cursor })}><Plus size={15} />{t('cal.addEvent')}</button>} /> : (
              <ul className="space-y-1.5">
                {(byDate.get(cursor) || []).map(it => (
                  <li key={it.id} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CAL_COLORS[it.kind] }} />
                    <span className="min-w-0 flex-1 truncate text-[12.5px]">{labelFor(it)}</span>
                    {it.time && <span className="num shrink-0 text-[11px] muted">{it.time}</span>}
                    {it.kind === 'event' && <button className="icon-btn h-6 w-6" onClick={() => openEvent(it)} aria-label={t('common.edit')}><ChevronRight size={13} className="rtl:rotate-180" /></button>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-4">
            <SectionHead title={t('common.add')} />
            <button className="btn-primary w-full" onClick={() => setModal({ open: true, date: cursor })}><Plus size={15} />{t('cal.addEvent')}</button>
            <div className="mt-4 space-y-1.5">
              {KINDS.map(k => (
                <div key={k} className="flex items-center justify-between text-[11.5px]">
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: CAL_COLORS[k] }} />{t(CAL_KEY[k] as never)}</span>
                  <span className="num muted">{(byDate.get(cursor) || []).filter(i => i.kind === k).length}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {view === 'agenda' && (
        <Card className="p-3 sm:p-4">
          {items.length === 0 ? <EmptyState title={t('cal.noEvents')} /> : (
            <ul className="divide-y divide-line">
              {items.map(it => (
                <li key={it.id} className="flex items-center gap-3 py-2.5">
                  <div className="w-12 shrink-0 text-center">
                    <p className="num text-[15px] font-bold leading-none">{Number(it.date.slice(8))}</p>
                    <p className="text-[9px] muted">{fmtDate(it.date, lang, { month: 'short' })}</p>
                  </div>
                  <span className="h-8 w-[2px] rounded-full" style={{ background: CAL_COLORS[it.kind] }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px]">{labelFor(it)}</p>
                    <p className="text-[10px] muted">{it.time || t(CAL_KEY[it.kind] as never)}</p>
                  </div>
                  {it.kind === 'event' && <button className="icon-btn h-7 w-7" onClick={() => openEvent(it)} aria-label={t('common.edit')}><ChevronRight size={14} className="rtl:rotate-180" /></button>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <EventModal open={modal.open} edit={modal.edit} date={modal.date} onClose={() => setModal({ open: false })} />
    </div>
  )

  function openEvent(it: CalItem) {
    const ev = state.events.find(e => 'e' + e.id === it.id)
    if (ev) setModal({ open: true, edit: ev })
  }
}

function EventModal({ open, edit, date, onClose }: { open: boolean; edit?: CalEvent; date?: string; onClose: () => void }) {
  const { t, update, notify, ask } = useApp()
  const [title, setTitle] = useState('')
  const [day, setDay] = useState(date || todayISO())
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [kind, setKind] = useState<CalEvent['kind']>('meeting')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(edit?.title || ''); setDay(edit?.date || date || todayISO())
    setStart(edit?.start || ''); setEnd(edit?.end || ''); setKind(edit?.kind || 'meeting'); setNotes(edit?.notes || '')
  }, [open, edit, date])

  const save = () => {
    if (!title.trim()) return
    update(d => {
      if (edit) {
        const e = d.events.find(x => x.id === edit.id)
        if (e) Object.assign(e, { title: title.trim(), date: day, start: start || undefined, end: end || undefined, kind, notes })
      } else {
        d.events.push({ id: uid(), title: title.trim(), date: day, start: start || undefined, end: end || undefined, kind, notes })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('cal.addEvent')}
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={async () => {
          if (await ask(t('common.delete') + '?')) { update(d => { d.events = d.events.filter(x => x.id !== edit.id) }); onClose() }
        }}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('cal.eventTitle')}><Input value={title} onChange={e => setTitle(e.target.value)} /></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label={t('common.date')}><Input type="date" value={day} onChange={e => setDay(e.target.value)} /></Field>
          <Field label={t('cal.start')}><Input type="time" value={start} onChange={e => setStart(e.target.value)} /></Field>
          <Field label={t('cal.end')}><Input type="time" value={end} onChange={e => setEnd(e.target.value)} /></Field>
        </div>
        <Field label={t('cal.kind')}>
          <Select value={kind} onChange={e => setKind(e.target.value as CalEvent['kind'])}>
            <option value="meeting">{t('cal.meeting')}</option>
            <option value="personal">{t('cal.personal')}</option>
            <option value="reminder">{t('cal.reminder')}</option>
          </Select>
        </Field>
        <Field label={t('common.notes')}><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></Field>
      </div>
    </Modal>
  )
}
