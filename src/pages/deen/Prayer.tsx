import React, { useMemo, useState } from 'react'
import { Compass, Info, MapPin, Moon, Settings2, Sparkles } from 'lucide-react'
import { useApp, useNow, useToday } from '../../store'
import { FARD_ORDER, METHODS, PRAYER_ORDER, distanceToMakkah, prayerClock, qiblaBearing, splitCountdown } from '../../lib/prayer'
import { fmtClock, monthKey, todayISO, uid } from '../../lib/dates'
import { hijriOf, nextOccasion, isWhiteDay } from '../../lib/hijri'
import { prayerInfo, prayerMonthStats, prayerNameKey, ramadanCountdown } from '../../lib/derive'
import { Card, Chip, Field, Input, Modal, Progress, SectionHead, Select, Toggle, cx } from '../../components/ui'
import { Ring } from '../../components/charts'
import { money } from '../../lib/format'
import type { PrayerName } from '../../types'

export default function Prayer() {
  const { state, t, lang, update, notify } = useApp()
  const today = useToday()
  const now = useNow(1000)
  const info = prayerInfo(state, now, today)
  const cd = splitCountdown(info.next.msLeft)
  const stats = prayerMonthStats(state, monthKey(today), today)
  const ramadan = ramadanCountdown(state, today)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [qiblaOpen, setQiblaOpen] = useState(false)
  const qibla = qiblaBearing(state.settings.prayer.lat, state.settings.prayer.lon)
  const dist = distanceToMakkah(state.settings.prayer.lat, state.settings.prayer.lon)
  const isFriday = new Date(today + 'T12:00:00').getDay() === 5
  const whiteDay = isWhiteDay(today, state.settings.hijriOffset)
  const isMondayOrThursday = [1, 4].includes(new Date(today + 'T12:00:00').getDay())
  const hijri = hijriOf(today, state.settings.hijriOffset)

  const toggle = (p: PrayerName) => update(d => {
    const log = d.prayerLog[today] || {}
    log[p] = !log[p]
    d.prayerLog[today] = log
  })

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden p-5 lg:col-span-2">
          <div className="pointer-events-none absolute inset-0 pattern-islamic opacity-70" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label flex items-center gap-1.5"><Moon size={12} /> {t('deen.nextPrayer')}</p>
                <p className="mt-1 text-[24px] font-bold leading-none">{t(prayerNameKey(info.next.name))}</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[12px] muted">
                  <MapPin size={12} />{state.settings.prayer.city} · {METHODS[state.settings.prayer.method].label[lang === 'ar' ? 'ar' : 'en']}
                </p>
              </div>
              <div className="shrink-0 text-end">
                <p className="num whitespace-nowrap text-[22px] font-bold text-accent">{fmtClock(info.next.at, lang)}</p>
                <button className="mt-1 text-[11px] font-semibold text-accent" onClick={() => setSettingsOpen(true)}>{t('common.edit')}</button>
              </div>
            </div>
            <div className="mt-5 flex items-end gap-3">
              <p className="num text-[38px] font-bold leading-none tracking-tight tabular-nums sm:text-[46px]">
                {String(cd.h).padStart(2, '0')}<span className="text-[20px] muted">:</span>{String(cd.m).padStart(2, '0')}<span className="text-[20px] muted">:</span>{String(cd.s).padStart(2, '0')}
              </p>
              <p className="mb-1 text-[11.5px] muted">{t('deen.remaining')}</p>
            </div>
            <div className="mt-5 flex items-center justify-between gap-1.5">
              {FARD_ORDER.map(p => {
                const done = info.log[p]
                return (
                  <button key={p} onClick={() => toggle(p)}
                    className={cx('flex flex-1 flex-col items-center gap-1.5 rounded-xl border py-2 text-[11px] font-medium transition-colors',
                      done ? 'border-accent/40 bg-accentSoft text-accent' : 'border-line text-muted hover:border-accent/30')}>
                    <span className={cx('grid h-6 w-6 place-items-center rounded-full border text-[10px]',
                      done ? 'border-accent bg-accent text-accentInk' : 'border-line')}>{done ? '✓' : ''}</span>
                    {t(prayerNameKey(p))}
                  </button>
                )
              })}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('deen.times')} sub={new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())} />
          <ul className="space-y-1">
            {PRAYER_ORDER.map(p => {
              const at = info.times[p]
              const isNext = info.next.name === p
              const done = info.log[p]
              return (
                <li key={p} className={cx('flex items-center gap-2 rounded-xl px-2.5 py-2', isNext && 'bg-accentSoft')}>
                  <span className={cx('h-1.5 w-1.5 rounded-full', isNext ? 'bg-accent' : done ? 'bg-good' : 'bg-line')} />
                  <span className={cx('flex-1 text-[12.5px]', isNext && 'font-semibold text-accent')}>{t(prayerNameKey(p))}</span>
                  <span className="num text-[12.5px]">{prayerClock(at)}</span>
                  {p !== 'sunrise' && (
                    <button onClick={() => toggle(p)} className={cx('grid h-5 w-5 place-items-center rounded-full border text-[9px]',
                      done ? 'border-good bg-good text-white' : 'border-line muted')} aria-label={t('deen.markPrayed')}>
                      {done ? '✓' : ''}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <button className="btn-ghost mt-3 w-full" onClick={() => setQiblaOpen(true)}>
            <Compass size={14} />{t('deen.qibla')} · {Math.round(qibla)}°
          </button>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <SectionHead title={t('deen.prayerHistory')} sub={fmtDateMonth(monthKey(today), lang)} />
          <div className="flex items-center gap-4">
            <Ring value={stats.pct} size={84} thickness={8} label={`${stats.pct}%`} sub={`${stats.done}/${stats.total}`} />
            <div className="space-y-1 text-[11.5px]">
              <p className="flex justify-between gap-3"><span className="muted">{t('common.days')}</span><span className="num font-semibold">{stats.days}</span></p>
              <p className="flex justify-between gap-3"><span className="muted">{t('deen.prayed')}</span><span className="num font-semibold">{stats.done}</span></p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {Object.entries(state.prayerLog).filter(([d]) => d.slice(0, 7) === monthKey(today)).sort().map(([d, log]) => {
              const count = FARD_ORDER.filter(p => log[p]).length
              return (
                <div key={d} className="flex flex-col items-center gap-0.5" title={`${d}: ${count}/5`}>
                  <span className="text-[8px] muted">{Number(d.slice(8))}</span>
                  <span className={cx('h-4 w-4 rounded-full border',
                    count === 5 ? 'border-good bg-good' : count >= 3 ? 'border-accent bg-accent/40' : count > 0 ? 'border-line bg-surface2' : 'border-line')} />
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('deen.ramadan')} />
          <div className="rounded-xl bg-accentSoft/60 px-3.5 py-3">
            <p className="text-[12.5px] font-semibold">
              {ramadan.now ? t('deen.ramadanNow') : t('deen.ramadanIn', { n: ramadan.days })}
            </p>
            <p className="mt-1 text-[10.5px] muted">{hijri.d} {['Muharram','Safar',"Rabi' I","Rabi' II",'Jumada I','Jumada II','Rajab',"Sha'ban",'Ramadan','Shawwal',"Dhu al-Qi'dah",'Dhu al-Hijjah'][hijri.m - 1]} {hijri.y} AH</p>
          </div>
          <ul className="mt-3 space-y-2 text-[11.5px]">
            <li className={cx('flex items-center justify-between rounded-lg px-2 py-1.5', isMondayOrThursday ? 'bg-accentSoft text-accent' : 'bg-surface2/50')}>
              <span>{t('deen.mondayThursday')}</span>{isMondayOrThursday && <Sparkles size={12} />}
            </li>
            <li className={cx('flex items-center justify-between rounded-lg px-2 py-1.5', whiteDay ? 'bg-accentSoft text-accent' : 'bg-surface2/50')}>
              <span>{t('deen.whiteDays')}</span>{whiteDay && <Sparkles size={12} />}
            </li>
            <li className={cx('flex items-center justify-between rounded-lg px-2 py-1.5', isFriday ? 'bg-accentSoft text-accent' : 'bg-surface2/50')}>
              <span>{t('deen.kahf')}</span>{isFriday && <Sparkles size={12} />}
            </li>
          </ul>
        </Card>

        <ZakatCard />
      </div>

      <PrayerSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <QiblaModal open={qiblaOpen} onClose={() => setQiblaOpen(false)} bearing={qibla} dist={dist} />
    </div>
  )
}

function fmtDateMonth(month: string, lang: 'en' | 'ar') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00'))
}

function ZakatCard() {
  const { state, t, lang, update, notify } = useApp()
  const [base, setBase] = useState('')
  const amount = Number(base) || 0
  return (
    <Card className="p-5">
      <SectionHead title={t('deen.zakat')} sub={t('deen.zakatHint')} />
      <Field label={t('deen.zakatBase')}>
        <div className="relative">
          <input className="input pe-14 num" inputMode="decimal" value={base} onChange={e => setBase(e.target.value)} placeholder="0" />
          <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold muted">{state.settings.currency}</span>
        </div>
      </Field>
      <div className="mt-3 flex items-end justify-between rounded-xl bg-accentSoft/60 px-3 py-2.5">
        <div>
          <p className="label">{t('deen.zakatDue')}</p>
          <p className="num text-[18px] font-bold text-accent">{money(amount * 0.025, lang, state.settings.currency)}</p>
        </div>
        <span className="text-[10px] muted">2.5%</span>
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-[10px] muted"><Info size={10} className="mt-0.5 shrink-0" />{t('deen.privacy')}</p>
    </Card>
  )
}

function QiblaModal({ open, onClose, bearing, dist }: { open: boolean; onClose: () => void; bearing: number; dist: number }) {
  const { t, lang } = useApp()
  const [heading, setHeading] = useState<number | null>(null)

  React.useEffect(() => {
    if (!open) return
    const handler = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof e.webkitCompassHeading === 'number') setHeading(e.webkitCompassHeading)
      else if (e.alpha !== null) setHeading(360 - e.alpha)
    }
    window.addEventListener('deviceorientation', handler as EventListener)
    return () => window.removeEventListener('deviceorientation', handler as EventListener)
  }, [open])

  const rotation = heading === null ? bearing : bearing - heading

  return (
    <Modal open={open} onClose={onClose} title={t('deen.qibla')}>
      <div className="flex flex-col items-center py-2">
        <div className="relative grid h-52 w-52 place-items-center rounded-full border border-line bg-surface2/40">
          {['N', 'E', 'S', 'W'].map((c, i) => (
            <span key={c} className="absolute text-[10px] font-semibold muted"
              style={{ transform: `rotate(${i * 90}deg) translateY(-88px) rotate(-${i * 90}deg)` }}>{c}</span>
          ))}
          <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `rotate(${rotation}deg)` }}>
            <div className="absolute left-1/2 top-3 -translate-x-1/2">
              <div className="h-0 w-0 border-x-[7px] border-b-[16px] border-x-transparent border-b-accent" />
            </div>
            <div className="absolute left-1/2 top-6 h-[86px] w-[2px] -translate-x-1/2 bg-accent/50" />
          </div>
          <div className="text-center">
            <p className="num text-[22px] font-bold">{Math.round(bearing)}°</p>
            <p className="text-[10px] muted">{t('deen.distanceMakkah')}</p>
            <p className="num text-[12px] font-semibold">{dist} km</p>
          </div>
        </div>
        <p className="mt-4 max-w-[36ch] text-center text-[11.5px] muted">
          {heading === null ? t('deen.qiblaHint', { deg: Math.round(bearing) }) : `${t('deen.qibla')} ${Math.round(rotation)}°`}
        </p>
      </div>
    </Modal>
  )
}

function PrayerSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, update, notify } = useApp()
  const p = state.settings.prayer
  const [city, setCity] = useState(p.city)
  const [lat, setLat] = useState(String(p.lat))
  const [lon, setLon] = useState(String(p.lon))
  const [method, setMethod] = useState(p.method)
  const [adj, setAdj] = useState(p.adjustments)

  React.useEffect(() => {
    if (!open) return
    setCity(p.city); setLat(String(p.lat)); setLon(String(p.lon)); setMethod(p.method); setAdj(p.adjustments)
  }, [open, p])

  const save = () => {
    update(d => {
      d.settings.prayer = { ...d.settings.prayer, city, lat: Number(lat) || 30.0444, lon: Number(lon) || 31.2357, method, adjustments: adj }
    })
    notify(t('common.saved'))
    onClose()
  }

  const presets = [
    { name: 'Cairo', lat: 30.0444, lon: 31.2357 },
    { name: 'Alexandria', lat: 31.2001, lon: 29.9187 },
    { name: 'Makkah', lat: 21.4225, lon: 39.8262 },
    { name: 'Riyadh', lat: 24.7136, lon: 46.6753 },
    { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
    { name: 'London', lat: 51.5072, lon: -0.1276 },
  ]

  return (
    <Modal open={open} onClose={onClose} title={t('settings.prayer')} wide
      footer={<><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={save}>{t('common.save')}</button></>}>
      <div className="space-y-3">
        <Field label={t('deen.location')}>
          <div className="flex flex-wrap gap-1.5">
            {presets.map(x => (
              <button key={x.name} onClick={() => { setCity(x.name); setLat(String(x.lat)); setLon(String(x.lon)) }}
                className={cx('rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold', city === x.name ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>
                {x.name}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('common.name')}><Input value={city} onChange={e => setCity(e.target.value)} /></Field>
          <Field label="Latitude"><Input value={lat} onChange={e => setLat(e.target.value)} dir="ltr" /></Field>
          <Field label="Longitude"><Input value={lon} onChange={e => setLon(e.target.value)} dir="ltr" /></Field>
        </div>
        <Field label={t('deen.method')}>
          <Select value={method} onChange={e => setMethod(e.target.value as typeof method)}>
            {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v.label[state.settings.lang === 'ar' ? 'ar' : 'en']}</option>)}
          </Select>
        </Field>
        <div>
          <p className="mb-1.5 text-[12px] font-medium muted">{t('deen.adjustments')} ({t('common.minutes')})</p>
          <div className="grid grid-cols-3 gap-2">
            {PRAYER_ORDER.map(k => (
              <Field key={k} label={t(prayerNameKey(k))}>
                <Input type="number" value={String(adj[k] ?? 0)} onChange={e => setAdj({ ...adj, [k]: Number(e.target.value) || 0 })} />
              </Field>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-surface2/60 px-3 py-2.5">
          <div>
            <p className="text-[12.5px] font-medium">{t('deen.salawat')}</p>
            <p className="text-[10.5px] muted" dir="rtl">{t('deen.salawatText')}</p>
          </div>
          <Toggle checked={p.salawatEnabled} onChange={v => update(d => { d.settings.prayer.salawatEnabled = v })} />
        </div>
        <p className="text-[10.5px] muted">{t('deen.privacy')}</p>
      </div>
    </Modal>
  )
}
