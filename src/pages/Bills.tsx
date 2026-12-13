import React, { useEffect, useState } from 'react'
import {
  CalendarClock, Check, ChevronDown, CircleDollarSign, CreditCard, Droplets, Flame, Home,
  Info, Pencil, Phone, Plus, Repeat, Trash2, Tv, Wifi, Zap,
} from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { billStatus, monthlyBillsTotal, yearlyBillsTotal } from '../lib/derive'
import { addDays, addMonths, diffDays, fmtDate, relativeDay, todayISO, uid } from '../lib/dates'
import { Card, Chip, EmptyState, Field, Input, MoneyInput, Modal, PageHead, Progress, SectionHead, Select, Textarea, cx } from '../components/ui'
import type { Bill, BillKind } from '../types'

const KIND_ICON: Record<BillKind, React.ReactNode> = {
  electricity: <Zap size={16} />, water: <Droplets size={16} />, gas: <Flame size={16} />,
  internet: <Wifi size={16} />, mobile: <Phone size={16} />, rent: <Home size={16} />,
  credit: <CreditCard size={16} />, loan: <CircleDollarSign size={16} />, subscription: <Tv size={16} />, other: <Repeat size={16} />,
}

export default function Bills() {
  const { state, t, lang, money, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [modal, setModal] = useState<{ open: boolean; edit?: Bill }>({ open: false })
  const [expanded, setExpanded] = useState<string | null>(null)
  const [payFor, setPayFor] = useState<Bill | null>(null)

  useEffect(() => {
    if (route.params.get('new') === 'bill') { setModal({ open: true }); navigate('/bills', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const bills = [...state.bills].sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
  const dueSoon = bills.filter(b => b.active && diffDays(b.dueDate, today) <= 7)
  const monthly = monthlyBillsTotal(state)
  const yearly = yearlyBillsTotal(state)

  const markPaid = (bill: Bill, amount: number) => {
    update(d => {
      const b = d.bills.find(x => x.id === bill.id)
      if (!b) return
      b.history.push({ id: uid(), date: today, amount })
      if (b.recurrence === 'monthly') b.dueDate = addMonths(b.dueDate, 1)
      else if (b.recurrence === 'yearly') b.dueDate = addMonths(b.dueDate, 12)
      else b.active = false
    })
    notify(t('common.saved'))
    setPayFor(null)
  }

  const remove = async (bill: Bill) => {
    if (await ask(t('common.delete') + '?')) {
      update(d => { d.bills = d.bills.filter(b => b.id !== bill.id) })
      notify(t('common.deleted'))
    }
  }

  return (
    <div>
      <PageHead title={t('bills.title')} sub={t('bills.sub')} action={
        <button className="btn-primary" onClick={() => setModal({ open: true })}><Plus size={15} />{t('bills.add')}</button>
      } />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="label">{t('bills.monthlyTotal')}</p>
          <p className="num mt-1 text-[20px] font-bold">{money(monthly)}</p>
          <p className="mt-1 text-[10.5px] muted">{state.bills.filter(b => b.active).length} {t('bills.title').toLowerCase()}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('bills.yearlyTotal')}</p>
          <p className="num mt-1 text-[20px] font-bold">{money(yearly)}</p>
          <p className="mt-1 text-[10.5px] muted">{t('common.year')}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('bills.dueSoon')}</p>
          <p className={cx('num mt-1 text-[20px] font-bold', dueSoon.length ? 'text-warn' : '')}>{dueSoon.length}</p>
          <p className="mt-1 text-[10.5px] muted">{money(dueSoon.reduce((s, b) => s + b.amount, 0))}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('common.paid')}</p>
          <p className="num mt-1 text-[20px] font-bold text-good">{money(state.bills.reduce((s, b) => s + b.history.reduce((x, h) => x + h.amount, 0), 0))}</p>
          <p className="mt-1 text-[10.5px] muted">{t('bills.paidHistory')}</p>
        </Card>
      </div>

      {bills.length === 0 ? (
        <EmptyState title={t('bills.noBills')} icon={<CircleDollarSign size={18} />}
          action={<button className="btn-primary" onClick={() => setModal({ open: true })}><Plus size={15} />{t('bills.add')}</button>} />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {bills.map(bill => {
              const st = billStatus(bill, today)
              const paidThis = bill.history.reduce((s, h) => s + h.amount, 0)
              return (
                <li key={bill.id} className="px-3 py-3 sm:px-4">
                  <div className="flex items-center gap-3">
                    <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                      st.due ? 'bg-danger/15 text-danger' : st.soon ? 'bg-warn/15 text-warn' : 'bg-surface2 text-muted')}>
                      {KIND_ICON[bill.kind]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-semibold">{bill.name}</p>
                        {!bill.active && <Chip tone="good">{t('common.done')}</Chip>}
                      </div>
                      <p className="truncate text-[10.5px] muted">
                        {t(('bills.' + bill.kind) as never)} · {t(('bills.' + bill.recurrence) as never)} · {relativeDay(bill.dueDate, lang, today)}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="num text-[13.5px] font-bold">{money(bill.amount)}</p>
                      {st.days <= 7 && st.days >= 0 && <p className={cx('text-[10px] font-semibold', st.days <= 1 ? 'text-danger' : 'text-warn')}>{st.days === 0 ? t('bills.reminder0') : st.days === 1 ? t('bills.reminder1') : st.days <= 3 ? t('bills.reminder3') : t('bills.reminder7')}</p>}
                      {st.days < 0 && <p className="text-[10px] font-semibold text-danger">{t('common.overdue')}</p>}
                    </div>
                    <button className="btn-ghost h-8 px-2 text-[11.5px]" onClick={() => setPayFor(bill)} disabled={!bill.active}>
                      <Check size={13} />{t('bills.markPaid')}
                    </button>
                    <button className="icon-btn h-8 w-8" onClick={() => setExpanded(expanded === bill.id ? null : bill.id)} aria-label={t('bills.paidHistory')}>
                      <ChevronDown size={15} className={cx('transition-transform', expanded === bill.id && 'rotate-180')} />
                    </button>
                  </div>
                  {expanded === bill.id && (
                    <div className="mt-3 rounded-xl bg-surface2/50 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[11px] font-semibold muted">{t('bills.paidHistory')} · {money(paidThis)}</p>
                        <div className="flex gap-1">
                          <button className="icon-btn h-7 w-7" onClick={() => setModal({ open: true, edit: bill })} aria-label={t('common.edit')}><Pencil size={13} /></button>
                          <button className="icon-btn h-7 w-7 hover:text-danger" onClick={() => remove(bill)} aria-label={t('common.delete')}><Trash2 size={13} /></button>
                        </div>
                      </div>
                      {bill.history.length === 0 ? <p className="text-[11px] muted">{t('common.empty')}</p> : (
                        <ul className="space-y-1">
                          {[...bill.history].sort((a, b) => (a.date < b.date ? 1 : -1)).map(h => (
                            <li key={h.id} className="flex items-center justify-between text-[11.5px]">
                              <span className="muted">{fmtDate(h.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                              <span className="num font-semibold">{money(h.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-2 flex items-center gap-1.5 text-[10px] muted"><Info size={10} />{t('bills.autoNext')}</p>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <BillModal open={modal.open} edit={modal.edit} onClose={() => setModal({ open: false })} />
      <Modal open={!!payFor} onClose={() => setPayFor(null)} title={t('bills.markPaid')}
        footer={<><button className="btn-ghost" onClick={() => setPayFor(null)}>{t('common.cancel')}</button>
          <button className="btn-primary" onClick={() => payFor && markPaid(payFor, payFor.amount)}>{t('common.confirm')}</button></>}>
        {payFor && (
          <div className="space-y-2">
            <p className="text-[13.5px] font-semibold">{payFor.name}</p>
            <p className="text-[12.5px] muted">{money(payFor.amount)} · {relativeDay(payFor.dueDate, lang, today)}</p>
            <p className="text-[11.5px] muted">{t('bills.autoNext')}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

function BillModal({ open, edit, onClose }: { open: boolean; edit?: Bill; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<BillKind>('electricity')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(todayISO())
  const [recurrence, setRecurrence] = useState<Bill['recurrence']>('monthly')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setName(edit?.name || ''); setKind(edit?.kind || 'electricity'); setAmount(edit ? String(edit.amount) : '')
    setDueDate(edit?.dueDate || todayISO()); setRecurrence(edit?.recurrence || 'monthly'); setNotes(edit?.notes || '')
  }, [open, edit])

  const save = () => {
    if (!name.trim() || !Number(amount)) return
    update(d => {
      if (edit) {
        const b = d.bills.find(x => x.id === edit.id)
        if (b) Object.assign(b, { name: name.trim(), kind, amount: Number(amount), dueDate, recurrence, notes })
      } else {
        d.bills.push({ id: uid(), name: name.trim(), kind, amount: Number(amount), dueDate, recurrence, active: true, notes, history: [], createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('bills.add')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} placeholder="Electricity" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('bills.kind')}>
            <Select value={kind} onChange={e => setKind(e.target.value as BillKind)}>
              {(['electricity', 'water', 'gas', 'internet', 'mobile', 'rent', 'credit', 'loan', 'subscription', 'other'] as BillKind[]).map(k => (
                <option key={k} value={k}>{t(('bills.' + k) as never)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('common.amount')}><MoneyInput value={amount} onChange={setAmount} currency={state.settings.currency} /></Field>
          <Field label={t('bills.nextDue')}><Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></Field>
          <Field label={t('bills.recurrence')}>
            <Select value={recurrence} onChange={e => setRecurrence(e.target.value as Bill['recurrence'])}>
              <option value="monthly">{t('bills.monthly')}</option>
              <option value="yearly">{t('bills.yearly')}</option>
              <option value="once">{t('bills.once')}</option>
            </Select>
          </Field>
        </div>
        <Field label={t('common.notes')}><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></Field>
      </div>
    </Modal>
  )
}
