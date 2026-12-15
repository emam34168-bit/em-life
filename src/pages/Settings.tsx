import React, { useRef, useState } from 'react'
import {
  Check, Cloud, Database, Download, Info, Languages, Moon, Palette, RefreshCw, Smartphone,
  Sparkles, Sun, Trash2, Upload, User,
} from 'lucide-react'
import { useApp } from '../store'
import { buildDemoState } from '../lib/seed'
import { METHODS } from '../lib/prayer'
import { defaultState } from '../store'
import { Card, Chip, Field, Input, PageHead, SectionHead, Select, Toggle, cx } from '../components/ui'
import { todayISO } from '../lib/dates'
import { DeviceReminderSettings } from '../components/DeviceReminders'
import { ChatTaskInboxSettings } from '../components/ChatTaskInbox'

export default function Settings() {
  const { state, t, lang, update, notify, ask, replaceAll, resetAll } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const s = state.settings
  const [importError, setImportError] = useState('')

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `em-life-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify(t('common.saved'))
  }

  const importJson = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || parsed.version !== 1) throw new Error('bad file')
        replaceAll(parsed)
        notify(t('common.saved'))
        setImportError('')
      } catch {
        setImportError(t('common.empty'))
      }
    }
    reader.readAsText(file)
  }

  const loadDemo = async () => {
    await replaceAll(buildDemoState(defaultState()))
    notify(t('common.saved'))
  }

  const clearAll = async () => {
    if (await ask(t('settings.clearConfirm'))) {
      await resetAll()
      notify(t('common.deleted'))
    }
  }

  return (
    <div>
      <PageHead title={t('settings.title')} sub={t('settings.sub')} />

      <div className="grid gap-4 lg:grid-cols-2">
        <ChatTaskInboxSettings />
        <DeviceReminderSettings />
        <Card className="p-5">
          <SectionHead title={t('settings.profile')} />
          <Field label={t('common.name')}>
            <Input value={s.name} onChange={e => update(d => { d.settings.name = e.target.value })} placeholder="Your name" />
          </Field>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-surface2/60 px-3 py-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accentSoft text-accent"><User size={16} /></span>
            <div>
              <p className="text-[12.5px] font-semibold">{s.name || 'EM Life'}</p>
              <p className="text-[10.5px] muted">{t('settings.syncLocal')}</p>
            </div>
            <Chip className="ms-auto" tone="accent">{t('common.egp')}</Chip>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('settings.appearance')} sub={t('settings.languageHint')} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-[12px] font-medium muted">{t('common.theme')}</p>
              <div className="flex gap-2">
                <button onClick={() => update(d => { d.settings.theme = 'dark' })} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[12px] font-semibold', s.theme === 'dark' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>
                  <Moon size={14} />{t('common.dark')}
                </button>
                <button onClick={() => update(d => { d.settings.theme = 'light' })} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[12px] font-semibold', s.theme === 'light' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>
                  <Sun size={14} />{t('common.light')}
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-medium muted">{t('common.language')}</p>
              <div className="flex gap-2">
                <button onClick={() => update(d => { d.settings.lang = 'en' })} className={cx('flex-1 rounded-xl border px-3 py-2.5 text-[12px] font-semibold', lang === 'en' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>English</button>
                <button onClick={() => update(d => { d.settings.lang = 'ar' })} className={cx('flex-1 rounded-xl border px-3 py-2.5 text-[12px] font-semibold', lang === 'ar' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>العربية</button>
              </div>
            </div>
            <Field label={t('common.currency')} hint={t('settings.currencyHint')}>
              <Select value={s.currency} onChange={e => update(d => { d.settings.currency = e.target.value })}>
                {['EGP', 'USD', 'EUR', 'SAR', 'AED', 'GBP'].map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label={t('settings.hijriOffset')}>
              <Select value={String(s.hijriOffset)} onChange={e => update(d => { d.settings.hijriOffset = Number(e.target.value) })}>
                {[-2, -1, 0, 1, 2].map(n => <option key={n} value={n}>{n > 0 ? `+${n}` : n}</option>)}
              </Select>
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('settings.budget')} />
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-medium">{t('fin.alert50')}</p>
              <p className="text-[10.5px] muted">50% · 75% · 90% · 100%</p>
            </div>
            <Toggle checked={s.budgetAlerts} onChange={v => update(d => { d.settings.budgetAlerts = v })} />
          </div>
          <Field className="mt-3" label={t('fin.budgetTotal')}>
            <Input type="number" value={String(s.monthlyBudget)} onChange={e => update(d => { d.settings.monthlyBudget = Number(e.target.value) || 0 })} />
          </Field>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('settings.prayer')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('deen.location')}>
              <Input value={s.prayer.city} onChange={e => update(d => { d.settings.prayer.city = e.target.value })} />
            </Field>
            <Field label={t('deen.method')}>
              <Select value={s.prayer.method} onChange={e => update(d => { d.settings.prayer.method = e.target.value as typeof s.prayer.method })}>
                {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v.label[lang === 'ar' ? 'ar' : 'en']}</option>)}
              </Select>
            </Field>
            <Field label="Latitude"><Input value={String(s.prayer.lat)} onChange={e => update(d => { d.settings.prayer.lat = Number(e.target.value) || 0 })} dir="ltr" /></Field>
            <Field label="Longitude"><Input value={String(s.prayer.lon)} onChange={e => update(d => { d.settings.prayer.lon = Number(e.target.value) || 0 })} dir="ltr" /></Field>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface2/60 px-3 py-2.5">
            <div>
              <p className="text-[12.5px] font-medium">{t('deen.salawat')}</p>
              <p className="text-[10.5px] muted" dir="rtl">{t('deen.salawatText')}</p>
            </div>
            <Toggle checked={s.prayer.salawatEnabled} onChange={v => update(d => { d.settings.prayer.salawatEnabled = v })} />
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('settings.work')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('att.workStart')}><Input type="time" value={s.work.start} onChange={e => update(d => { d.settings.work.start = e.target.value })} /></Field>
            <Field label={t('att.workEnd')}><Input type="time" value={s.work.end} onChange={e => update(d => { d.settings.work.end = e.target.value })} /></Field>
            <Field label={t('att.salary')}><Input type="number" value={String(s.work.salary)} onChange={e => update(d => { d.settings.work.salary = Number(e.target.value) || 0 })} /></Field>
            <Field label={t('att.annualAllowance')}><Input type="number" value={String(s.work.annualLeave)} onChange={e => update(d => { d.settings.work.annualLeave = Number(e.target.value) || 0 })} /></Field>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('settings.sync')} />
          <div className="flex items-center gap-3 rounded-xl bg-surface2/60 px-3 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accentSoft text-accent"><Database size={16} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold">{t('settings.syncLocal')}</p>
              <p className="text-[10.5px] muted">{t('settings.syncSoon')}</p>
            </div>
            <Chip tone="good"><Check size={11} />{t('common.saved')}</Chip>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-line px-3 py-2.5 text-[11px] muted">
            <Cloud size={13} className="mt-0.5 shrink-0" />
            <p>{t('settings.aboutBody')}</p>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <SectionHead title={t('settings.data')} sub={t('settings.dataSub')} />
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="btn-ghost justify-start" onClick={exportJson}><Download size={15} />{t('settings.exportJson')}</button>
            <button className="btn-ghost justify-start" onClick={() => fileRef.current?.click()}><Upload size={15} />{t('settings.importJson')}</button>
            <button className="btn-ghost justify-start" onClick={loadDemo}><Sparkles size={15} />{t('settings.loadDemo')}</button>
            <button className="btn-danger justify-start" onClick={clearAll}><Trash2 size={15} />{t('settings.clearDemo')}</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = '' }} />
          {importError && <p className="mt-2 text-[11px] text-danger">{importError}</p>}
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line px-3 py-2.5">
            <Smartphone size={14} className="mt-0.5 shrink-0 text-accent" />
            <div>
              <p className="text-[12px] font-semibold">{t('settings.install')}</p>
              <p className="text-[10.5px] muted">{t('settings.installHint')}</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <SectionHead title={t('settings.about')} />
          <p className="text-[12px] muted">{t('settings.aboutBody')}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip tone="muted">React + TypeScript</Chip>
            <Chip tone="muted">Tailwind CSS</Chip>
            <Chip tone="muted">IndexedDB</Chip>
            <Chip tone="muted">PWA</Chip>
            <Chip tone="muted">v1.0</Chip>
          </div>
        </Card>
      </div>
    </div>
  )
}
