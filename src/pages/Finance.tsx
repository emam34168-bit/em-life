import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight, ArrowLeftRight, ArrowUpRight, Banknote, Building2, ChevronRight, Landmark,
  Pencil, PiggyBank, Plus, Search, Smartphone, Trash2, Wallet as WalletIcon, Filter,
} from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import {
  accountBalance, budgetOf, budgetStatus, dailyAllowance, dailySpendSeries, lastMonths,
  monthTotals, monthlySeries, spentByCategory, totalBalance,
} from '../lib/derive'
import { addMonths, fmtDate, monthKey, parseISO, todayISO } from '../lib/dates'
import { pct } from '../lib/format'
import { Card, Chip, EmptyState, Field, Input, MoneyInput, Modal, PageHead, Progress, SectionHead, Segmented, Select, Textarea, cx, useLocalModal } from '../components/ui'
import { AreaLine, BarList, Donut, GroupedBars, Legend } from '../components/charts'
import type { Account, AccountType, Transaction } from '../types'
import { uid } from '../lib/dates'

const ACCOUNT_ICONS: Record<AccountType, React.ReactNode> = {
  cash: <Banknote size={16} />, bank: <Landmark size={16} />, instapay: <Smartphone size={16} />, wallet: <WalletIcon size={16} />,
}

export default function Finance() {
  const { state, t, lang, money, catName, update, notify, ask } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const [tab, setTab] = useState<'overview' | 'transactions' | 'budgets' | 'savings'>('overview')
  const [month, setMonth] = useState(monthKey(today))
  const [query, setQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'transfer'>('all')
  const [filterCat, setFilterCat] = useState('all')
  const [txModal, setTxModal] = useState<{ open: boolean; edit?: Transaction }>({ open: false })
  const [accModal, setAccModal] = useState<{ open: boolean; edit?: Account }>({ open: false })
  const [budgetModal, setBudgetModal] = useState(false)
  const [savingsModal, setSavingsModal] = useState<{ open: boolean; id?: string }>({ open: false })
  const [catModal, setCatModal] = useState(false)

  useEffect(() => {
    if (route.params.get('new') === 'tx') { setTxModal({ open: true }); navigate('/finance', { replace: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params])

  const totals = monthTotals(state, month)
  const bs = budgetStatus(state, month)
  const series = useMemo(() => monthlySeries(state, 6, month), [state, month])
  const byCat = useMemo(() => spentByCategory(state, month), [state, month])
  const daily = useMemo(() => dailySpendSeries(state, month), [state, month])
  const allowance = dailyAllowance(state, today)
  const accountList = state.accounts.filter(a => !a.archived)

  const txList = useMemo(() => {
    return state.transactions
      .filter(tx => tx.date.slice(0, 7) === month)
      .filter(tx => filterType === 'all' || tx.type === filterType)
      .filter(tx => filterCat === 'all' || tx.categoryId === filterCat)
      .filter(tx => {
        if (!query.trim()) return true
        const q = query.toLowerCase()
        return (tx.note || '').toLowerCase().includes(q) || catName(tx.categoryId).toLowerCase().includes(q)
      })
      .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1))
  }, [state.transactions, month, filterType, filterCat, query, catName])

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const tx of txList) map.set(tx.date, [...(map.get(tx.date) || []), tx])
    return [...map.entries()]
  }, [txList])

  const deleteTx = async (tx: Transaction) => {
    if (await ask(t('fin.deleteTx'))) {
      update(d => { d.transactions = d.transactions.filter(x => x.id !== tx.id) })
      notify(t('common.deleted'))
    }
  }

  const catColor = (id?: string) => state.categories.find(c => c.id === id)?.color || '#94A3B8'
  const catIcon = (id?: string) => state.categories.find(c => c.id === id)?.icon || 'circle-ellipsis'

  return (
    <div>
      <PageHead title={t('fin.title')} sub={t('fin.sub')} action={
        <>
          <button className="btn-ghost" onClick={() => setAccModal({ open: true })}><Plus size={15} />{t('fin.addAccount')}</button>
          <button className="btn-primary" onClick={() => setTxModal({ open: true })}><Plus size={15} />{t('fin.addTx')}</button>
        </>
      } />

      {/* accounts strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="col-span-2 p-4 lg:col-span-1">
          <p className="label">{t('common.total')}</p>
          <p className="num mt-1 text-[22px] font-bold">{money(totalBalance(state))}</p>
          <p className="mt-1 text-[11px] muted">{accountList.length} {t('fin.accounts').toLowerCase()}</p>
        </Card>
        {accountList.map(a => (
          <Card key={a.id} className="group relative p-4">
            <button className="absolute end-2 top-2 icon-btn h-7 w-7 opacity-0 transition group-hover:opacity-100"
              onClick={() => setAccModal({ open: true, edit: a })} aria-label={t('common.edit')}><Pencil size={13} /></button>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: a.color + '22', color: a.color }}>{ACCOUNT_ICONS[a.type]}</span>
              <span className="truncate text-[12px] font-medium">{a.name}</span>
            </div>
            <p className="num mt-2 text-[16px] font-bold">{money(accountBalance(state, a.id))}</p>
            <p className="text-[10.5px] muted">{t(('fin.' + a.type) as never)}</p>
          </Card>
        ))}
      </div>

      {/* budget + allowance */}
      <Card className="mb-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-[180px] flex-1">
            <div className="flex items-center gap-2">
              <p className="label">{t('fin.budgetTotal')}</p>
              <button className="text-[11px] font-semibold text-accent" onClick={() => setBudgetModal(true)}>{t('common.edit')}</button>
            </div>
            <p className="num mt-1 text-[20px] font-bold">{money(bs.budget)}</p>
          </div>
          <div className="flex-1">
            <p className="label">{t('fin.budgetSpent')}</p>
            <p className="num mt-1 text-[20px] font-bold text-danger">{money(bs.spent)}</p>
          </div>
          <div className="flex-1">
            <p className="label">{t('fin.budgetRemaining')}</p>
            <p className={cx('num mt-1 text-[20px] font-bold', bs.remaining < 0 ? 'text-danger' : 'text-good')}>{money(bs.remaining)}</p>
          </div>
          <div className="flex-1">
            <p className="label">{t('dash.allowance')}</p>
            <p className="num mt-1 text-[20px] font-bold">{money(allowance.perDay)}</p>
            <p className="text-[10.5px] muted">{allowance.daysLeft} {t('common.days')} {t('common.left')}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] muted">
            <span>{pct(bs.pct, lang)} {t('fin.budgetOf')}</span>
            <span className="num">{money(bs.spent)} / {money(bs.budget)}</span>
          </div>
          <Progress value={bs.pct} tone={bs.pct >= 100 ? 'danger' : bs.pct >= 75 ? 'warn' : 'accent'} height={8} />
          {bs.budget > 0 && (
            <div className="mt-2 flex gap-3 text-[10px] muted">
              {[50, 75, 90, 100].map(th => (
                <span key={th} className={cx('inline-flex items-center gap-1', bs.pct >= th && 'font-semibold text-fg')}>
                  <span className={cx('h-1.5 w-1.5 rounded-full', bs.pct >= th ? (th >= 90 ? 'bg-danger' : th >= 75 ? 'bg-warn' : 'bg-accent') : 'bg-line')} />{th}%
                </span>
              ))}
            </div>
          )}
        </div>
      </Card>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Segmented value={tab} onChange={setTab} className="max-w-full overflow-x-auto" options={[
          { value: 'overview', label: t('fin.overview') },
          { value: 'transactions', label: t('fin.txTab') },
          { value: 'budgets', label: t('fin.budgets') },
          { value: 'savings', label: t('fin.savings') },
        ]} />
        <div className="hidden items-center gap-1.5 sm:flex">
          <button className="icon-btn" onClick={() => setMonth(addMonths(month + '-01', -1).slice(0, 7))} aria-label="previous">‹</button>
          <span className="num min-w-[76px] text-center text-[12px] font-semibold">{fmtDate(month + '-01', lang, { month: 'short', year: 'numeric' })}</span>
          <button className="icon-btn" onClick={() => setMonth(addMonths(month + '-01', 1).slice(0, 7))} aria-label="next">›</button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-6">
          <Card className="p-4 sm:p-5 lg:col-span-4">
            <SectionHead title={t('fin.compare')} sub={`${fmtDate(month + '-01', lang, { month: 'long' })}`} />
            <GroupedBars data={series.map(s => ({ a: s.income, b: s.expense }))} labels={series.map(s => s.month.slice(5))} height={170} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Legend items={[{ label: t('fin.income'), color: '#22C55E' }, { label: t('fin.expense'), color: '#EF4444' }]} />
              <div className="flex gap-4 text-[11.5px]">
                <span className="text-good">+{money(totals.income, true)}</span>
                <span className="text-danger">-{money(totals.expense, true)}</span>
                <span className="font-semibold">{t('common.total')}: {money(totals.net, true)}</span>
              </div>
            </div>
          </Card>
          <Card className="p-4 sm:p-5 lg:col-span-2">
            <SectionHead title={t('fin.breakdown')} sub={t('common.thisMonth')} />
            {byCat.length === 0 ? <EmptyState title={t('fin.noTx')} /> : (
              <Donut
                slices={byCat.slice(0, 5).map(c => ({ label: catName(c.categoryId), value: c.amount, color: catColor(c.categoryId) }))}
                center={money(byCat.reduce((s, c) => s + c.amount, 0), true)} sub={t('fin.expense')}
              />
            )}
          </Card>
          <Card className="p-4 sm:p-5 lg:col-span-4">
            <SectionHead title={t('fin.trend')} sub={t('fin.expense')} />
            <AreaLine points={daily.map(d => d.amount)} labels={daily.map(d => String(d.day))} color="#EF4444" format={(n) => money(n, true)} />
          </Card>
          <Card className="p-4 sm:p-5 lg:col-span-2">
            <SectionHead title={t('fin.categoryBudgets')} action={<button className="text-[11px] font-semibold text-accent" onClick={() => setBudgetModal(true)}>{t('common.edit')}</button>} />
            <ul className="space-y-2.5">
              {state.categories.filter(c => c.kind === 'expense').slice(0, 6).map(c => {
                const spent = byCat.find(x => x.categoryId === c.id)?.amount || 0
                const budget = budgetOf(state, month, c.id)
                return (
                  <li key={c.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: c.color }} /><span className="truncate">{catName(c.id)}</span></span>
                      <span className="num shrink-0 muted">{money(spent, true)}{budget ? ` / ${money(budget, true)}` : ''}</span>
                    </div>
                    <Progress value={budget ? (spent / budget) * 100 : 0} tone={budget && spent > budget ? 'danger' : 'accent'} height={5} />
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'transactions' && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <div className="relative min-w-[160px] flex-1">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 muted" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('fin.searchPlaceholder')} className="input ps-9 py-2" />
            </div>
            <Segmented value={filterType} onChange={setFilterType} options={[
              { value: 'all', label: t('common.all') }, { value: 'expense', label: t('fin.expense') },
              { value: 'income', label: t('fin.income') }, { value: 'transfer', label: t('fin.transfer') },
            ]} />
            <Select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="w-auto min-w-[130px] py-2">
              <option value="all">{t('common.category')}</option>
              {state.categories.map(c => <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>)}
            </Select>
            <button className="icon-btn" onClick={() => setCatModal(true)} aria-label={t('fin.newCategory')}><Plus size={16} /></button>
          </div>
          {txList.length === 0 ? (
            <div className="p-4"><EmptyState title={t('fin.noTx')} body={t('fin.transferNote')} action={<button className="btn-primary" onClick={() => setTxModal({ open: true })}><Plus size={15} />{t('fin.addTx')}</button>} /></div>
          ) : (
            <div>
              {grouped.map(([date, rows]) => (
                <div key={date}>
                  <div className="flex items-center justify-between bg-surface2/50 px-4 py-1.5 text-[10.5px] font-semibold muted">
                    <span>{fmtDate(date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    <span className="num">
                      {money(rows.reduce((s, r) => s + (r.type === 'income' ? r.amount : r.type === 'expense' ? -r.amount : 0), 0))}
                    </span>
                  </div>
                  <ul className="divide-y divide-line">
                    {rows.map(tx => (
                      <li key={tx.id} className="group flex items-center gap-3 px-4 py-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                          style={{ background: catColor(tx.categoryId) + '1f', color: tx.type === 'transfer' ? 'var(--muted)' : catColor(tx.categoryId) }}>
                          {tx.type === 'transfer' ? <ArrowLeftRight size={14} /> : tx.type === 'income' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium">{tx.note || catName(tx.categoryId) || t('fin.transfer')}</p>
                          <p className="truncate text-[10.5px] muted">
                            {tx.type === 'transfer'
                              ? `${state.accounts.find(a => a.id === tx.accountId)?.name} → ${state.accounts.find(a => a.id === tx.toAccountId)?.name}`
                              : `${catName(tx.categoryId)} · ${state.accounts.find(a => a.id === tx.accountId)?.name || ''}`}
                          </p>
                        </div>
                        <span className={cx('num text-[13px] font-semibold', tx.type === 'income' ? 'text-good' : tx.type === 'expense' ? 'text-danger' : 'muted')}>
                          {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}{money(tx.amount)}
                        </span>
                        <div className="flex shrink-0 gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <button className="icon-btn h-7 w-7" onClick={() => setTxModal({ open: true, edit: tx })} aria-label={t('common.edit')}><Pencil size={13} /></button>
                          <button className="icon-btn h-7 w-7 hover:text-danger" onClick={() => deleteTx(tx)} aria-label={t('common.delete')}><Trash2 size={13} /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'budgets' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4 sm:p-5">
            <SectionHead title={t('fin.budgetTotal')} sub={fmtDate(month + '-01', lang, { month: 'long', year: 'numeric' })}
              action={<button className="btn-ghost h-8 px-2 text-[11.5px]" onClick={() => setBudgetModal(true)}>{t('fin.setBudget')}</button>} />
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="num text-[26px] font-bold">{money(bs.budget)}</p>
                <p className="mt-1 text-[11.5px] muted">{t('fin.budgetSpent')}: <span className="num font-semibold text-danger">{money(bs.spent)}</span></p>
              </div>
              <div className="text-end">
                <p className="label">{t('fin.budgetRemaining')}</p>
                <p className={cx('num text-[18px] font-bold', bs.remaining < 0 ? 'text-danger' : 'text-good')}>{money(bs.remaining)}</p>
              </div>
            </div>
            <Progress className="mt-4" value={bs.pct} tone={bs.pct >= 100 ? 'danger' : bs.pct >= 75 ? 'warn' : 'accent'} height={9} />
            <p className="mt-2 text-[11px] muted">{pct(bs.pct, lang)} {t('fin.budgetOf')}</p>
          </Card>
          <Card className="p-4 sm:p-5">
            <SectionHead title={t('fin.categoryBudgets')} />
            <ul className="space-y-3">
              {state.categories.filter(c => c.kind === 'expense').map(c => {
                const spent = byCat.find(x => x.categoryId === c.id)?.amount || 0
                const budget = budgetOf(state, month, c.id)
                return (
                  <li key={c.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                      <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{catName(c.id)}</span>
                      <span className="num muted">{money(spent, true)} / {budget ? money(budget, true) : '—'}</span>
                    </div>
                    <Progress value={budget ? (spent / budget) * 100 : 0} tone={budget && spent > budget ? 'danger' : budget && spent / budget > 0.75 ? 'warn' : 'accent'} height={5} />
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'savings' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.savings.map(g => (
            <Card key={g.id} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-semibold">{g.name}</p>
                  <p className="mt-0.5 text-[11px] muted">{g.kind === 'emergency' ? t('fin.emergency') : t('fin.savings')}</p>
                </div>
                <span className={cx('grid h-9 w-9 place-items-center rounded-xl', g.kind === 'emergency' ? 'bg-warn/15 text-warn' : 'bg-accentSoft text-accent')}>
                  <PiggyBank size={17} />
                </span>
              </div>
              <p className="num mt-3 text-[20px] font-bold">{money(g.saved)}</p>
              <p className="text-[11px] muted">{t('fin.target')}: {money(g.target)}</p>
              <Progress className="mt-2" value={(g.saved / g.target) * 100} height={6} />
              <div className="mt-3 flex gap-2">
                <button className="btn-ghost flex-1 px-2 text-[11.5px]" onClick={() => setSavingsModal({ open: true, id: g.id })}><Plus size={13} />{t('fin.addToSavings')}</button>
                {g.deadline && <span className="chip-muted">{fmtDate(g.deadline, lang)}</span>}
              </div>
            </Card>
          ))}
          <button onClick={() => setSavingsModal({ open: true })} className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-[12.5px] muted hover:border-accent/50 hover:text-fg">
            <Plus size={18} />{t('fin.addGoal')}
          </button>
        </div>
      )}

      <TxModal open={txModal.open} edit={txModal.edit} onClose={() => setTxModal({ open: false })} />
      <AccountModal open={accModal.open} edit={accModal.edit} onClose={() => setAccModal({ open: false })} />
      <BudgetModal open={budgetModal} month={month} onClose={() => setBudgetModal(false)} />
      <SavingsModal open={savingsModal.open} id={savingsModal.id} onClose={() => setSavingsModal({ open: false })} />
      <CategoryModal open={catModal} onClose={() => setCatModal(false)} />
    </div>
  )
}

function TxModal({ open, edit, onClose }: { open: boolean; edit?: Transaction; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const [type, setType] = useState<Transaction['type']>('expense')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setType(edit?.type || 'expense')
    setAmount(edit ? String(edit.amount) : '')
    setAccountId(edit?.accountId || state.accounts[0]?.id || '')
    setToAccountId(edit?.toAccountId || state.accounts[1]?.id || '')
    setCategoryId(edit?.categoryId || state.categories.find(c => c.kind === 'expense')?.id || '')
    setDate(edit?.date || todayISO())
    setNote(edit?.note || '')
    setError('')
  }, [open, edit, state.accounts, state.categories])

  const cats = state.categories.filter(c => c.kind === (type === 'income' ? 'income' : 'expense'))

  const save = () => {
    const value = Number(amount)
    if (!value || value <= 0) return setError(t('common.invalidAmount'))
    if (!accountId) return setError(t('common.required'))
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) return setError(t('fin.to'))
    update(d => {
      const payload: Transaction = {
        id: edit?.id || uid(), type, amount: value, date, accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        categoryId: type === 'transfer' ? undefined : categoryId,
        note: note.trim() || undefined,
        createdAt: edit?.createdAt || new Date().toISOString(),
      }
      if (edit) d.transactions = d.transactions.map(x => (x.id === edit.id ? payload : x))
      else d.transactions.push(payload)
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('fin.addTx')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Segmented className="w-full" value={type} onChange={setType} options={[
          { value: 'expense', label: t('fin.expense') }, { value: 'income', label: t('fin.income') }, { value: 'transfer', label: t('fin.transfer') },
        ]} />
        <Field label={t('common.amount')} error={error}>
          <MoneyInput value={amount} onChange={setAmount} currency={state.settings.currency} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={type === 'transfer' ? t('fin.from') : t('common.account')}>
            <Select value={accountId} onChange={e => setAccountId(e.target.value)}>
              {state.accounts.filter(a => !a.archived).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          {type === 'transfer' ? (
            <Field label={t('fin.to')}>
              <Select value={toAccountId} onChange={e => setToAccountId(e.target.value)}>
                {state.accounts.filter(a => !a.archived).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          ) : (
            <Field label={t('common.category')}>
              <Select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                {cats.map(c => <option key={c.id} value={c.id}>{state.settings.lang === 'ar' ? c.nameAr : c.nameEn}</option>)}
              </Select>
            </Field>
          )}
        </div>
        <Field label={t('common.date')}><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
        <Field label={t('fin.note')} hint={type === 'transfer' ? t('fin.transferNote') : undefined}>
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('fin.notePlaceholder')} />
        </Field>
      </div>
    </Modal>
  )
}

function AccountModal({ open, edit, onClose }: { open: boolean; edit?: Account; onClose: () => void }) {
  const { state, t, update, notify, ask } = useApp()
  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('cash')
  const [opening, setOpening] = useState('0')
  const [color, setColor] = useState('#3DF0A5')

  useEffect(() => {
    if (!open) return
    setName(edit?.name || '')
    setType(edit?.type || 'cash')
    setOpening(String(edit?.openingBalance ?? 0))
    setColor(edit?.color || '#3DF0A5')
  }, [open, edit])

  const save = () => {
    if (!name.trim()) return
    update(d => {
      if (edit) {
        const a = d.accounts.find(x => x.id === edit.id)
        if (a) { a.name = name.trim(); a.type = type; a.openingBalance = Number(opening) || 0; a.color = color }
      } else {
        d.accounts.push({ id: uid(), name: name.trim(), type, openingBalance: Number(opening) || 0, color, createdAt: new Date().toISOString() })
      }
    })
    notify(t('common.saved'))
    onClose()
  }

  const remove = async () => {
    if (!edit) return
    if (await ask(t('fin.deleteAccount'))) {
      update(d => { d.accounts = d.accounts.filter(a => a.id !== edit.id) })
      onClose()
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={edit ? t('common.edit') : t('fin.addAccount')}
      footer={<>
        {edit && <button className="btn-danger me-auto" onClick={remove}><Trash2 size={14} />{t('common.delete')}</button>}
        <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={save}>{t('common.save')}</button>
      </>}>
      <div className="space-y-3">
        <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} placeholder="CIB" /></Field>
        <Field label={t('fin.accountType')}>
          <div className="grid grid-cols-2 gap-2">
            {(['cash', 'bank', 'instapay', 'wallet'] as AccountType[]).map(k => (
              <button key={k} onClick={() => setType(k)}
                className={cx('flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[12.5px] font-medium',
                  type === k ? 'border-accent bg-accentSoft text-accent' : 'border-line bg-surface2/50')}>
                {ACCOUNT_ICONS[k]}{t(('fin.' + k) as never)}
              </button>
            ))}
          </div>
        </Field>
        <Field label={t('fin.openingBalance')}><MoneyInput value={opening} onChange={setOpening} currency={state.settings.currency} /></Field>
        <Field label={t('common.theme')}>
          <div className="flex gap-2">
            {['#3DF0A5', '#38BDF8', '#A78BFA', '#F43F5E', '#F59E0B', '#22C55E'].map(c => (
              <button key={c} onClick={() => setColor(c)} className={cx('h-8 w-8 rounded-full border-2', color === c ? 'border-fg' : 'border-transparent')} style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  )
}

function BudgetModal({ open, month, onClose }: { open: boolean; month: string; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const [total, setTotal] = useState('')
  const [cats, setCats] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setTotal(String(budgetOf(state, month, null) || ''))
    const map: Record<string, string> = {}
    for (const c of state.categories.filter(x => x.kind === 'expense')) {
      const v = budgetOf(state, month, c.id)
      map[c.id] = v ? String(v) : ''
    }
    setCats(map)
  }, [open, month, state])

  const save = () => {
    update(d => {
      const set = (catId: string | null, value: number) => {
        const existing = d.budgets.find(b => b.month === month && b.categoryId === catId)
        if (existing) existing.amount = value
        else d.budgets.push({ id: uid(), month, categoryId: catId, amount: value })
      }
      set(null, Number(total) || 0)
      for (const [catId, v] of Object.entries(cats)) set(catId, Number(v) || 0)
      d.settings.monthlyBudget = Number(total) || 0
    })
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('fin.budgets')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('fin.budgetTotal')} hint={t('fin.budgetOf')}>
          <MoneyInput value={total} onChange={setTotal} currency={state.settings.currency} />
        </Field>
        <div className="divider" />
        {state.categories.filter(c => c.kind === 'expense').map(c => (
          <div key={c.id} className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px]">
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              <span className="truncate">{state.settings.lang === 'ar' ? c.nameAr : c.nameEn}</span>
            </span>
            <input className="input w-28 py-1.5 text-end num" inputMode="decimal" value={cats[c.id] ?? ''}
              onChange={e => setCats({ ...cats, [c.id]: e.target.value })} placeholder="0" />
          </div>
        ))}
      </div>
    </Modal>
  )
}

function SavingsModal({ open, id, onClose }: { open: boolean; id?: string; onClose: () => void }) {
  const { state, t, update, notify, money } = useApp()
  const goal = state.savings.find(g => g.id === id)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saved, setSaved] = useState('')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    if (!open) return
    setName(goal?.name || '')
    setTarget(goal ? String(goal.target) : '')
    setSaved(goal ? String(goal.saved) : '')
    setAmount('')
  }, [open, goal])

  const save = () => {
    if (goal) {
      update(d => {
        const g = d.savings.find(x => x.id === goal.id)
        if (g) g.saved = Math.max(0, g.saved + (Number(amount) || 0))
      })
    } else {
      if (!name.trim()) return
      update(d => d.savings.push({ id: uid(), name: name.trim(), target: Number(target) || 0, saved: Number(saved) || 0, kind: 'goal' }))
    }
    notify(t('common.saved'))
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={goal ? t('fin.addToSavings') : t('fin.addGoal')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      {goal ? (
        <div className="space-y-3">
          <p className="text-[13px] font-semibold">{goal.name}</p>
          <p className="text-[12px] muted">{money(goal.saved)} {t('common.of')} {money(goal.target)}</p>
          <Field label={t('common.amount')}><MoneyInput value={amount} onChange={setAmount} currency={state.settings.currency} /></Field>
        </div>
      ) : (
        <div className="space-y-3">
          <Field label={t('common.name')}><Input value={name} onChange={e => setName(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('fin.target')}><MoneyInput value={target} onChange={setTarget} currency={state.settings.currency} /></Field>
            <Field label={t('fin.saved')}><MoneyInput value={saved} onChange={setSaved} currency={state.settings.currency} /></Field>
          </div>
        </div>
      )}
    </Modal>
  )
}

function CategoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const [nameEn, setNameEn] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [kind, setKind] = useState<'expense' | 'income'>('expense')

  const save = () => {
    if (!nameEn.trim() && !nameAr.trim()) return
    update(d => d.categories.push({
      id: uid(), key: 'custom-' + uid(), nameEn: nameEn.trim() || nameAr.trim(), nameAr: nameAr.trim() || nameEn.trim(),
      color: '#94A3B8', icon: 'circle-ellipsis', kind, custom: true,
    }))
    notify(t('common.saved'))
    setNameEn(''); setNameAr('')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('fin.newCategory')}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('fin.categoryName')}><Input value={nameEn} onChange={e => setNameEn(e.target.value)} placeholder="Coffee" /></Field>
        <Field label="الاسم بالعربي"><Input value={nameAr} onChange={e => setNameAr(e.target.value)} placeholder="قهوة" dir="rtl" /></Field>
        <Segmented value={kind} onChange={setKind} options={[{ value: 'expense', label: t('fin.expense') }, { value: 'income', label: t('fin.income') }]} />
        <p className="text-[11px] muted">{state.categories.length} {t('common.category')}</p>
      </div>
    </Modal>
  )
}
