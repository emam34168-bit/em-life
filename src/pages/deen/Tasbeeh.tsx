import React, { useState } from 'react'
import { RotateCcw, Vibrate } from 'lucide-react'
import { useApp } from '../../store'
import { Card, Chip, SectionHead, Toggle, cx } from '../../components/ui'
import { Ring } from '../../components/charts'

const TARGETS = [33, 34, 99, 100]

export default function Tasbeeh() {
  const { state, t, update } = useApp()
  const [vibrate, setVibrate] = useState(true)
  const { count, target, total } = state.tasbeeh

  const tap = () => {
    update(d => {
      d.tasbeeh.count += 1
      d.tasbeeh.total += 1
      d.tasbeeh.lastAt = new Date().toISOString()
    })
    if (vibrate && navigator.vibrate) navigator.vibrate(state.tasbeeh.count + 1 >= target ? [40, 60, 40] : 10)
  }

  const cycle = Math.min(100, (count / target) * 100)

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 pattern-islamic opacity-60" />
        <div className="relative flex flex-col items-center">
          <p className="text-[26px] leading-none" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>سُبْحَانَ اللَّهِ</p>
          <p className="mt-1 text-[11px] muted">SubhanAllah</p>

          <button onClick={tap}
            className="relative mt-7 grid h-56 w-56 place-items-center rounded-full border border-line bg-surface2/50 transition-transform active:scale-[0.97]">
            <Ring value={cycle} size={216} thickness={10} label={
              <span>
                <span className="num block text-[52px] font-bold leading-none">{count}</span>
                <span className="mt-1 block text-[11px] muted">/ {target}</span>
              </span>
            } />
          </button>

          <div className="mt-7 flex items-center gap-2">
            {TARGETS.map(n => (
              <button key={n} onClick={() => update(d => { d.tasbeeh.target = n; d.tasbeeh.count = 0 })}
                className={cx('rounded-xl px-3 py-1.5 text-[12px] font-semibold', target === n ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>
                {n}
              </button>
            ))}
          </div>

          <div className="mt-5 flex w-full max-w-xs items-center justify-between gap-2">
            <button className="btn-ghost flex-1" onClick={() => update(d => { d.tasbeeh.count = 0 })}>
              <RotateCcw size={14} />{t('deen.resetCounter')}
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
              <Vibrate size={14} className="muted" />
              <Toggle checked={vibrate} onChange={setVibrate} label={t('deen.vibrate')} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="label">{t('deen.totalLifetime')}</p>
          <p className="num mt-1 text-[22px] font-bold">{total.toLocaleString()}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('deen.target')}</p>
          <p className="num mt-1 text-[22px] font-bold">{target}</p>
        </Card>
        <Card className="p-4">
          <p className="label">{t('common.progress')}</p>
          <p className="num mt-1 text-[22px] font-bold">{Math.round(cycle)}%</p>
        </Card>
      </div>

      <Card className="p-4">
        <SectionHead title={t('deen.tasbeeh')} sub={t('deen.source')} />
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { ar: 'سُبْحَانَ اللَّهِ', en: 'Glory be to Allah' },
            { ar: 'الْحَمْدُ لِلَّهِ', en: 'All praise is due to Allah' },
            { ar: 'اللَّهُ أَكْبَرُ', en: 'Allah is the Greatest' },
            { ar: 'لَا إِلَهَ إِلَّا اللَّهُ', en: 'There is no god but Allah' },
          ].map(z => (
            <div key={z.ar} className="rounded-xl bg-surface2/50 px-3 py-2.5">
              <p className="text-[15px]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{z.ar}</p>
              <p className="mt-0.5 text-[10.5px] muted">{z.en}</p>
            </div>
          ))}
        </div>
        <Chip className="mt-3" tone="muted">Sahih Muslim</Chip>
      </Card>
    </div>
  )
}
