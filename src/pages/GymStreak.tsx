import React from 'react'
import { Check, Dumbbell, Flame, Trophy } from 'lucide-react'
import { useApp, useToday } from '../store'
import { useRouter } from '../router'
import { addDays, todayISO } from '../lib/dates'
import { gymStreak, markGymToday } from '../lib/gymStreak'
import { Card, PageHead, cx } from '../components/ui'

export default function GymStreak() {
  const { state, update, ask, lang } = useApp()
  const { navigate } = useRouter()
  const today = useToday()
  const days = state.settings.gymStreakDays ?? []
  const status = gymStreak(days, today)
  const daySet = new Set(days)
  const l = (ar: string, en: string) => lang === 'ar' ? ar : en
  const num = (v: number) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB').format(v)
  const dateFmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', timeZone: 'UTC' })
  const log = () => {
    const date = todayISO()
    update(d => { d.settings.gymStreakDays = markGymToday(d.settings.gymStreakDays ?? [], date) })
  }
  const undo = async () => {
    const date = todayISO()
    if (await ask(l('تلغي تسجيل تمرين النهارده؟', 'Undo today’s gym check-in?'))) {
      update(d => { d.settings.gymStreakDays = (d.settings.gymStreakDays ?? []).filter(day => day !== date) })
    }
  }

  return (
    <div>
      <PageHead title={l('الجيم', 'Gym')} sub={l('تابع أيام تمرينك، يوم بيوم.', 'Track your gym days, one day at a time.')} />
      <Card className="mb-3 overflow-hidden border-accent/25 bg-accentSoft p-5 sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-bold">{l('ستريك التمرين', 'Gym streak')}</p>
            <p className="mt-2 text-5xl font-extrabold leading-none tabular-nums text-accent" aria-live="polite">
              {num(status.current)}
              <span className="ms-2 text-base font-bold">{l('يوم ورا بعض', status.current === 1 ? 'day in a row' : 'days in a row')}</span>
            </p>
          </div>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface text-accent" aria-hidden="true"><Flame size={26} /></span>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-1.5" aria-label={l('آخر سبعة أيام', 'Last seven days')}>
          {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map(date => {
            const marked = daySet.has(date)
            const day = dateFmt.format(new Date(date + 'T00:00:00Z'))
            return <div key={date} className="min-w-0 text-center" aria-label={`${day}: ${marked ? l('اتسجل', 'Logged') : l('مش متسجل', 'Not logged')}`}>
              <p className="mb-1 truncate text-[10px] font-semibold muted">{date === today ? l('اليوم', 'Today') : day}</p>
              <span className={cx('mx-auto grid h-8 w-full max-w-10 place-items-center rounded-xl border', marked ? 'border-accent bg-accent text-accentInk' : 'border-line bg-surface/70 text-muted')}>
                {marked ? <Check size={16} aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-line" />}
              </span>
            </div>
          })}
        </div>
        <button type="button" className="btn-primary mt-5 min-h-12 w-full justify-center" onClick={log} disabled={status.markedToday}>
          {status.markedToday ? <Check size={18} /> : <Dumbbell size={18} />}
          {status.markedToday ? l('تم تسجيل تمرين النهارده', 'Today’s workout is logged') : l('سجّل تمرين النهارده', 'Log today’s workout')}
        </button>
        {status.markedToday && <button type="button" className="btn-ghost mx-auto mt-2 flex" onClick={undo}>{l('إلغاء تسجيل النهارده', 'Undo today’s check-in')}</button>}
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4"><Trophy size={17} className="mb-2 text-warn" /><p className="text-xs muted">{l('أطول ستريك', 'Longest streak')}</p><p className="mt-1 text-2xl font-bold">{num(status.longest)}</p></Card>
        <Card className="p-4"><Dumbbell size={17} className="mb-2 text-accent" /><p className="text-xs muted">{l('إجمالي أيام التمرين', 'Total workout days')}</p><p className="mt-1 text-2xl font-bold">{num(status.total)}</p></Card>
      </div>
      <p className="my-4 text-xs leading-relaxed muted">{l('اليوم بيتحسب مرة واحدة بتوقيت القاهرة. لو يوم كامل عدى من غير تسجيل، الستريك الجديد بيبدأ من ١ في التمرين اللي بعده.', 'Each Cairo day counts once. After a full day without a check-in, the next workout begins a new streak at 1.')}</p>
      <button type="button" className="btn-ghost" onClick={() => navigate('/fitness')}>{l('تفاصيل التمارين', 'Workout details')}</button>
    </div>
  )
}
