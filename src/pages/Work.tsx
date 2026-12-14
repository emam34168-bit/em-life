import React, { useEffect, useMemo, useState } from 'react'
import {
  Archive, Briefcase, CalendarClock, ChevronRight, ExternalLink, Link2, Mail, Palette,
  ListChecks, Phone, Plus, Receipt, Trash2, TrendingUp, Users,
} from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { freelanceRevenue, isActiveProject, projectHours, projectOutstanding, projectPaid, ACTIVE_STATUSES } from '../lib/derive'
import { addDays, diffDays, fmtDate, monthKey, todayISO, uid } from '../lib/dates'
import { Card, Chip, EmptyState, Field, Input, Modal, MoneyInput, PageHead, Progress, SectionHead, Segmented, Select, Textarea, cx } from '../components/ui'
import type { Client, Project, ProjectStatus } from '../types'

const STATUS_TONE: Record<ProjectStatus, 'muted' | 'accent' | 'warn' | 'good' | 'danger'> = {
  brief: 'muted', research: 'muted', progress: 'accent', internal: 'warn', client: 'warn',
  revisions: 'warn', approved: 'good', delivered: 'good', paid: 'good',
}

const STATUS_LABEL: Record<ProjectStatus, string> = {
  brief: 'work.briefReceived', research: 'work.research', progress: 'work.inProgress',
  internal: 'work.internalReview', client: 'work.clientReview', revisions: 'work.revisions',
  approved: 'work.approved', delivered: 'work.delivered', paid: 'work.paid',
}

export default function Work() {
  const { state, t, lang, money, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [tab, setTab] = useState<'projects' | 'clients'>('projects')
  const [projectModal, setProjectModal] = useState<{ open: boolean; edit?: Project }>({ open: false })
  const [clientModal, setClientModal] = useState<{ open: boolean; edit?: Client }>({ open: false })
  const [showArchived, setShowArchived] = useState(false)

  useEffect(() => {
    if (route.params.get('new') === 'project') { setProjectModal({ open: true }); navigate('/work', { replace: true }) }
    if (route.params.get('new') === 'client') { setClientModal({ open: true }); navigate('/work', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const projects = state.projects.filter(p => (showArchived ? true : !p.archived))
  const revenue = freelanceRevenue(state, monthKey(today))
  const outstanding = state.projects.reduce((s, p) => s + projectOutstanding(p), 0)
  const active = state.projects.filter(isActiveProject)
  const totalProjectHours = state.projects.reduce((sum, p) => sum + projectHours(p), 0)
  const totalValue = state.projects.reduce((sum, p) => sum + p.price, 0)

  return (
    <div>
      <PageHead title={t('work.title')} sub={t('work.sub')} action={
        <>
          <button className="btn-ghost" onClick={() => navigate('/work/tasks')}><ListChecks size={15} />{lang === 'ar' ? 'مهام الشغل' : 'Work tasks'}</button>
          <button className="btn-ghost" onClick={() => setClientModal({ open: true })}><Plus size={15} />{t('work.addClient')}</button>
          <button className="btn-primary" onClick={() => setProjectModal({ open: true })}><Plus size={15} />{t('work.addProject')}</button>
        </>
      } />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="label">{t('work.revenue')}</p>
          <p className="num mt-1 text-[20px] font-bold text-good">{money(revenue)}</p>
          <p className="mt-1 text-[10.5px] muted">{fmtDate(monthKey(today) + '-01', lang, { month: 'long' })}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('work.outstanding')}</p>
          <p className={cx('num mt-1 text-[20px] font-bold', outstanding > 0 ? 'text-warn' : '')}>{money(outstanding)}</p>
          <p className="mt-1 text-[10.5px] muted">{state.projects.filter(p => projectOutstanding(p) > 0).length} {t('work.projects').toLowerCase()}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('dash.projects')}</p>
          <p className="num mt-1 text-[20px] font-bold">{active.length}</p>
          <p className="mt-1 text-[10.5px] muted">{state.clients.length} {t('work.clients').toLowerCase()}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('work.hours')}</p>
          <p className="num mt-1 text-[20px] font-bold">{Math.round(totalProjectHours)}</p>
          <p className="mt-1 text-[10.5px] muted">{t('work.profitability')}: {money(totalProjectHours > 0 ? totalValue / totalProjectHours : 0, true)}/{t('common.hr')}</p>
        </Card>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <Segmented value={tab} onChange={setTab} options={[
          { value: 'projects', label: t('work.projects'), icon: <Palette size={13} /> },
          { value: 'clients', label: t('work.clients'), icon: <Users size={13} /> },
        ]} />
        {tab === 'projects' && (
          <button className={cx('chip', showArchived ? 'chip-accent' : 'chip-muted')} onClick={() => setShowArchived(v => !v)}>
            <Archive size={11} />{t('work.archive')}
          </button>
        )}
      </div>

      {tab === 'projects' && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {projects.length === 0 && <div className="sm:col-span-2 xl:col-span-3"><EmptyState title={t('work.noProjects')} icon={<Briefcase size={18} />}
            action={<button className="btn-primary" onClick={() => setProjectModal({ open: true })}><Plus size={15} />{t('work.addProject')}</button>} /></div>}
          {projects.map(p => {
            const client = state.clients.find(c => c.id === p.clientId)
            const done = p.deliverables.filter(d => d.done).length
            const paid = projectPaid(p)
            const out = projectOutstanding(p)
            const days = p.deadline ? diffDays(p.deadline, today) : null
            return (
              <button key={p.id} onClick={() => setProjectModal({ open: true, edit: p })}
                className="card card-hover p-4 text-start">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">{p.name}</p>
                    <p className="mt-0.5 truncate text-[11px] muted">{client?.name || t(('work.' + p.type) as never)}</p>
                  </div>
                  <Chip tone={STATUS_TONE[p.status]}>{t(STATUS_LABEL[p.status] as never)}</Chip>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] muted">
                  <span className="flex items-center gap-1"><CalendarClock size={11} />{p.deadline ? fmtDate(p.deadline, lang, { day: 'numeric', month: 'short' }) : '—'}</span>
                  {days !== null && <span className={cx(days < 0 ? 'text-danger' : days <= 3 ? 'text-warn' : '')}>{days < 0 ? `${Math.abs(days)}d ${t('common.overdue')}` : `${days}d`}</span>}
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] muted">
                    <span>{t('work.deliverables')}</span><span className="num">{done}/{p.deliverables.length}</span>
                  </div>
                  <Progress value={p.deliverables.length ? (done / p.deliverables.length) * 100 : 0} height={5} />
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-line pt-2.5">
                  <div>
                    <p className="num text-[14px] font-bold">{money(p.price)}</p>
                    <p className="text-[10px] muted">{t('common.paid')}: {money(paid)}</p>
                  </div>
                  {out > 0 && <span className="chip-warn">{money(out)} {t('work.outstanding').toLowerCase()}</span>}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'clients' && (
        <Card className="overflow-hidden">
          {state.clients.length === 0 ? <div className="p-4"><EmptyState title={t('work.noClients')} icon={<Users size={18} />}
            action={<button className="btn-primary" onClick={() => setClientModal({ open: true })}><Plus size={15} />{t('work.addClient')}</button>} /></div> : (
            <ul className="divide-y divide-line">
              {state.clients.map(c => {
                const list = state.projects.filter(p => p.clientId === c.id)
                const total = list.reduce((s, p) => s + projectPaid(p), 0)
                return (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-accentSoft text-[12px] font-bold text-accent">{c.name.slice(0, 2).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{c.name}</p>
                      <p className="truncate text-[10.5px] muted">{list.length} {t('work.projects').toLowerCase()} · {money(total)} {t('common.paid').toLowerCase()}</p>
                    </div>
                    <button className="icon-btn h-8 w-8" onClick={() => setClientModal({ open: true, edit: c })} aria-label={t('common.edit')}><ChevronRight size={15} className="rtl:rotate-180" /></button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )}

      <ProjectModal open={projectModal.open} edit={projectModal.edit} onClose={() => setProjectModal({ open: false })} />
      <ClientModal open={clientModal.open} edit={clientModal.edit} onClose={() => setClientModal({ open: false })} />
    </div>
  )
}

function ClientModal({ open, edit, onClose }: { open: boolean; edit?: Client; onClose: () => void }) {
  const { t, update, notify, ask } = useApp()
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setName(edit?.name || ''); setCompany(edit?.company || ''); setEmail(edit?.email || ''); setPhone(edit?.phone || ''); setNotes(edit?.notes || '')
  }, [open, edit])

  const save = () => {
    if (!name.trim()) return
    update(d => {
      if (edit) {
        const c = d.clients.find(x => x.id === edit.id)
        if (c) Object.assign(c, { name: name.trim(), company, email, phone, notes })
      } else {
        d.clients.push({ id: uid(), name: name.trim(), company, email, phone, notes, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  const remove = async () => {
    if (!edit) return
    if (await ask(t('common.delete') + '?')) {
      update(d => { d.clients = d.clients.filter(c => c.id !== edit.id) })
      onClose()
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('work.addClient')}
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={remove}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label={t('work.company')}><Input value={company} onChange={e => setCompany(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('work.email')}><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>
          <Field label={t('work.phone')}><Input value={phone} onChange={e => setPhone(e.target.value)} dir="ltr" /></Field>
        </div>
        <Field label={t('common.notes')}><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></Field>
      </div>
    </Modal>
  )
}

function ProjectModal({ open, edit, onClose }: { open: boolean; edit?: Project; onClose: () => void }) {
  const { state, t, lang, money, update, notify, ask } = useApp()
  const [name, setName] = useState('')
  const [clientId, setClientId] = useState('')
  const [type, setType] = useState<Project['type']>('freelance')
  const [status, setStatus] = useState<ProjectStatus>('brief')
  const [brief, setBrief] = useState('')
  const [deadline, setDeadline] = useState('')
  const [price, setPrice] = useState('')
  const [revisions, setRevisions] = useState('0')
  const [deliverables, setDeliverables] = useState<Project['deliverables']>([])
  const [links, setLinks] = useState<Project['links']>([])
  const [hours, setHours] = useState<Project['hours']>([])
  const [payments, setPayments] = useState<Project['payments']>([])
  const [newDeliverable, setNewDeliverable] = useState('')
  const [newLinkLabel, setNewLinkLabel] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')
  const [newHours, setNewHours] = useState('')
  const [newPayment, setNewPayment] = useState('')

  useEffect(() => {
    if (!open) return
    setName(edit?.name || '')
    setClientId(edit?.clientId || '')
    setType(edit?.type || 'freelance')
    setStatus(edit?.status || 'brief')
    setBrief(edit?.brief || '')
    setDeadline(edit?.deadline || '')
    setPrice(edit ? String(edit.price) : '')
    setRevisions(String(edit?.revisions ?? 0))
    setDeliverables(edit?.deliverables || [])
    setLinks(edit?.links || [])
    setHours(edit?.hours || [])
    setPayments(edit?.payments || [])
    setNewDeliverable(''); setNewLinkLabel(''); setNewLinkUrl(''); setNewHours(''); setNewPayment('')
  }, [open, edit])

  const paid = payments.reduce((s, p) => s + p.amount, 0)
  const outstanding = Math.max(0, (Number(price) || 0) - paid)
  const totalHours = hours.reduce((s, h) => s + h.minutes, 0) / 60

  const save = () => {
    if (!name.trim()) return
    const payload = {
      name: name.trim(), clientId: clientId || undefined, type, status, brief,
      deadline: deadline || undefined, price: Number(price) || 0, revisions: Number(revisions) || 0,
      deliverables, links, hours, payments,
    }
    update(d => {
      if (edit) {
        const p = d.projects.find(x => x.id === edit.id)
        if (p) Object.assign(p, payload)
      } else {
        d.projects.push({ id: uid(), ...payload, archived: false, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  const remove = async () => {
    if (!edit) return
    if (await ask(t('work.deleteProject'))) {
      update(d => { d.projects = d.projects.filter(p => p.id !== edit.id) })
      onClose()
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? edit.name : t('work.addProject')} wide
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={remove}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} /></Field>
          <Field label={t('work.client')}>
            <Select value={clientId} onChange={e => setClientId(e.target.value)}>
              <option value="">{t('common.none')}</option>
              {state.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label={t('work.type')}>
            <Select value={type} onChange={e => setType(e.target.value as Project['type'])}>
              <option value="freelance">{t('work.freelance')}</option>
              <option value="fulltime">{t('work.fulltime')}</option>
            </Select>
          </Field>
          <Field label={t('work.status')}>
            <Select value={status} onChange={e => setStatus(e.target.value as ProjectStatus)}>
              {(['brief', 'research', 'progress', 'internal', 'client', 'revisions', 'approved', 'delivered', 'paid'] as ProjectStatus[]).map(s => (
                <option key={s} value={s}>{t(STATUS_LABEL[s] as never)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('work.deadline')}><Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></Field>
          <Field label={t('work.price')}><MoneyInput value={price} onChange={setPrice} currency={state.settings.currency} /></Field>
        </div>

        {/* pipeline */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium muted">{t('work.status')}</p>
          <div className="flex flex-wrap gap-1">
            {(['brief', 'research', 'progress', 'internal', 'client', 'revisions', 'approved', 'delivered', 'paid'] as ProjectStatus[]).map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={cx('rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors',
                  status === s ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted hover:text-fg')}>
                {t(STATUS_LABEL[s] as never)}
              </button>
            ))}
          </div>
        </div>

        <Field label={t('work.brief')}><Textarea value={brief} onChange={e => setBrief(e.target.value)} rows={3} /></Field>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* deliverables */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium muted">{t('work.deliverables')}</p>
            <ul className="space-y-1.5">
              {deliverables.map(d => (
                <li key={d.id} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1.5">
                  <input type="checkbox" checked={d.done} className="accent-[var(--accent)]"
                    onChange={() => setDeliverables(deliverables.map(x => x.id === d.id ? { ...x, done: !x.done } : x))} />
                  <span className={cx('flex-1 text-[12px]', d.done && 'muted line-through')}>{d.title}</span>
                  <button className="icon-btn h-6 w-6 hover:text-danger" onClick={() => setDeliverables(deliverables.filter(x => x.id !== d.id))} aria-label={t('common.delete')}><Trash2 size={12} /></button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input value={newDeliverable} onChange={e => setNewDeliverable(e.target.value)} placeholder={t('work.addDeliverable')} className="py-1.5 text-[12px]"
                onKeyDown={e => { if (e.key === 'Enter' && newDeliverable.trim()) { setDeliverables([...deliverables, { id: uid(), title: newDeliverable.trim(), done: false }]); setNewDeliverable('') } }} />
              <button className="btn-ghost px-2.5 py-1.5" onClick={() => { if (newDeliverable.trim()) { setDeliverables([...deliverables, { id: uid(), title: newDeliverable.trim(), done: false }]); setNewDeliverable('') } }}><Plus size={13} /></button>
            </div>
          </div>

          {/* links */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium muted">{t('work.links')}</p>
            <ul className="space-y-1.5">
              {links.map(l => (
                <li key={l.id} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1.5">
                  <Link2 size={12} className="muted" />
                  <a href={l.url} target="_blank" rel="noreferrer" className="flex-1 truncate text-[12px] text-accent hover:underline">{l.label}</a>
                  <button className="icon-btn h-6 w-6 hover:text-danger" onClick={() => setLinks(links.filter(x => x.id !== l.id))} aria-label={t('common.delete')}><Trash2 size={12} /></button>
                </li>
              ))}
            </ul>
            <div className="mt-2 space-y-1.5">
              <Input value={newLinkLabel} onChange={e => setNewLinkLabel(e.target.value)} placeholder="Behance" className="py-1.5 text-[12px]" />
              <div className="flex gap-2">
                <Input value={newLinkUrl} onChange={e => setNewLinkUrl(e.target.value)} placeholder="https://" className="py-1.5 text-[12px]" dir="ltr" />
                <button className="btn-ghost px-2.5 py-1.5" onClick={() => {
                  if (!newLinkUrl.trim()) return
                  const url = newLinkUrl.startsWith('http') ? newLinkUrl.trim() : 'https://' + newLinkUrl.trim()
                  setLinks([...links, { id: uid(), label: newLinkLabel.trim() || url.replace(/^https?:\/\//, '').split('/')[0], url }])
                  setNewLinkLabel(''); setNewLinkUrl('')
                }}><Plus size={13} /></button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* hours */}
          <div>
            <p className="mb-1.5 flex items-center justify-between text-[11px] font-medium muted">
              <span>{t('work.hours')}</span>
              <span className="num">{totalHours.toFixed(1)} {t('common.hr')}</span>
            </p>
            <ul className="max-h-32 space-y-1 overflow-y-auto">
              {hours.map(h => (
                <li key={h.id} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1 text-[11.5px]">
                  <span className="flex-1">{fmtDate(h.date, lang)} · {h.minutes} {t('common.minutes')}</span>
                  <button className="icon-btn h-5 w-5 hover:text-danger" onClick={() => setHours(hours.filter(x => x.id !== h.id))} aria-label={t('common.delete')}><Trash2 size={11} /></button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input value={newHours} onChange={e => setNewHours(e.target.value)} placeholder={t('work.logHours')} className="py-1.5 text-[12px]" inputMode="numeric" />
              <button className="btn-ghost px-2.5 py-1.5" onClick={() => {
                const m = Number(newHours)
                if (!m) return
                setHours([...hours, { id: uid(), date: todayISO(), minutes: Math.round(m * 60 > 0 && m <= 24 ? m * 60 : m) }])
                setNewHours('')
              }}><Plus size={13} /></button>
            </div>
            <p className="mt-1 text-[10px] muted">{t('common.minutes')} · e.g. 2.5 = 2h 30m</p>
          </div>

          {/* payments */}
          <div>
            <p className="mb-1.5 flex items-center justify-between text-[11px] font-medium muted">
              <span>{t('work.paidAmount')}</span>
              <span className="num">{money(paid)} / {money(Number(price) || 0)}</span>
            </p>
            <Progress value={Number(price) ? (paid / Number(price)) * 100 : 0} tone={outstanding > 0 ? 'warn' : 'good'} height={6} />
            <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto">
              {payments.map(p => (
                <li key={p.id} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1 text-[11.5px]">
                  <Receipt size={11} className="muted" />
                  <span className="flex-1">{fmtDate(p.date, lang)} {p.note ? `· ${p.note}` : ''}</span>
                  <span className="num font-semibold">{money(p.amount)}</span>
                  <button className="icon-btn h-5 w-5 hover:text-danger" onClick={() => setPayments(payments.filter(x => x.id !== p.id))} aria-label={t('common.delete')}><Trash2 size={11} /></button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input value={newPayment} onChange={e => setNewPayment(e.target.value)} placeholder={t('work.addPayment')} className="py-1.5 text-[12px]" inputMode="decimal" />
              <button className="btn-ghost px-2.5 py-1.5" onClick={() => {
                const amount = Number(newPayment)
                if (!amount) return
                setPayments([...payments, { id: uid(), amount, date: todayISO() }])
                setNewPayment('')
              }}><Plus size={13} /></button>
            </div>
            {outstanding > 0 && <p className="mt-1 text-[10.5px] text-warn">{t('work.outstanding')}: {money(outstanding)}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-line pt-3">
          <Field label={t('work.revisions')}><Input type="number" min="0" value={revisions} onChange={e => setRevisions(e.target.value)} /></Field>
          <Field label={t('work.profitability')}>
            <p className="input flex items-center justify-between">
              <span className="num">{totalHours > 0 ? money((Number(price) || 0) / totalHours, true) : '—'}</span>
              <span className="text-[10px] muted">/ {t('common.hr')}</span>
            </p>
          </Field>
        </div>
      </div>
    </Modal>
  )
}
