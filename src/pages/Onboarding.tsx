import React, { useState } from 'react'
import { ArrowRight, Sparkles, Wallet } from 'lucide-react'
import { useApp, defaultState } from '../store'
import { buildDemoState } from '../lib/seed'
import { Logo } from '../components/Layout'
import { Card, Field, Input, cx } from '../components/ui'

export default function Onboarding() {
  const { state, update, replaceAll, notify, t } = useApp()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(state.settings.name)
  const [mode, setMode] = useState<'empty' | 'demo'>('empty')

  const finish = async () => {
    if (mode === 'demo') {
      const demo = buildDemoState(defaultState())
      demo.settings = { ...demo.settings, name: name.trim() || demo.settings.name, lang: state.settings.lang, theme: state.settings.theme, onboarded: true }
      await replaceAll(demo)
    } else {
      update(d => { d.settings.name = name.trim(); d.settings.onboarded = true })
      notify(t('common.saved'))
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 py-10">
      <Card className="w-full max-w-md overflow-hidden">
        <div className="relative overflow-hidden border-b border-line p-6">
          <div className="pointer-events-none absolute -end-10 -top-10 h-40 w-40 rounded-full bg-accent/10 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <Logo size={44} />
            <div>
              <p className="text-[17px] font-bold leading-tight">{t('onboarding.welcome')}</p>
              <p className="text-[11.5px] muted">{t('app.tagline')}</p>
            </div>
          </div>
          <p className="relative mt-4 text-[12.5px] leading-relaxed muted">{t('onboarding.sub')}</p>
        </div>

        <div className="p-6">
          {step === 0 && (
            <div className="space-y-4">
              <Field label={t('onboarding.lang')}>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => update(d => { d.settings.lang = 'en' })}
                    className={cx('rounded-xl border px-3 py-3 text-[13px] font-semibold', state.settings.lang === 'en' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>English</button>
                  <button onClick={() => update(d => { d.settings.lang = 'ar' })}
                    className={cx('rounded-xl border px-3 py-3 text-[13px] font-semibold', state.settings.lang === 'ar' ? 'border-accent bg-accentSoft text-accent' : 'border-line')}>العربية</button>
                </div>
              </Field>
              <Field label={t('onboarding.yourName')}>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoFocus />
              </Field>
              <button className="btn-primary w-full" onClick={() => setStep(1)}>{t('onboarding.ready')} <ArrowRight size={15} className="rtl:rotate-180" /></button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2.5">
              <button onClick={() => setMode('empty')}
                className={cx('flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-start', mode === 'empty' ? 'border-accent bg-accentSoft' : 'border-line')}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-fg"><Wallet size={16} /></span>
                <span className="flex-1">
                  <span className="block text-[13px] font-semibold">{t('onboarding.startEmpty')}</span>
                  <span className="block text-[10.5px] muted">{t('onboarding.startEmptySub')}</span>
                </span>
              </button>
              <button onClick={() => setMode('demo')}
                className={cx('flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-start', mode === 'demo' ? 'border-accent bg-accentSoft' : 'border-line')}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-accent"><Sparkles size={16} /></span>
                <span className="flex-1">
                  <span className="block text-[13px] font-semibold">{t('onboarding.demo')}</span>
                  <span className="block text-[10.5px] muted">{t('onboarding.demoSub')}</span>
                </span>
              </button>
              <button className="btn-primary mt-2 w-full" onClick={finish}>{t('onboarding.ready')} <ArrowRight size={15} className="rtl:rotate-180" /></button>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
