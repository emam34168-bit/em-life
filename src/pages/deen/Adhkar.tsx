import React, { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, RotateCcw } from 'lucide-react'
import { useApp, useToday } from '../../store'
import { useRouter } from '../../router'
import { ADHKAR_SETS } from '../../data/adhkar'
import { Card, Chip, Progress, cx } from '../../components/ui'
import { Ring } from '../../components/charts'

export default function Adhkar() {
  const { state, t, lang, update } = useApp()
  const today = useToday()
  const { route } = useRouter()
  const requestedSet = route.params.get('set')
  const [setId, setSetId] = useState(ADHKAR_SETS[0].id)
  const [openIds, setOpenIds] = useState<string[]>([])
  const set = ADHKAR_SETS.find(s => s.id === setId)!
  useEffect(() => {
    if (ADHKAR_SETS.some(s => s.id === requestedSet)) { setSetId(requestedSet!); setOpenIds([]) }
  }, [requestedSet])
  const log = state.adhkarLog[today] || {}

  const doneCount = useMemo(() => set.items.filter(i => (log[i.id] || 0) >= i.count).length, [set, log])
  const pct = set.items.length ? (doneCount / set.items.length) * 100 : 0

  const tap = (itemId: string, count: number) => {
    update(d => {
      const day = d.adhkarLog[today] || {}
      const current = day[itemId] || 0
      day[itemId] = current >= count ? 0 : Math.min(count, current + 1)
      d.adhkarLog[today] = day
    })
    if (navigator.vibrate) navigator.vibrate(8)
  }

  const resetSet = () => update(d => {
    const day = d.adhkarLog[today] || {}
    for (const i of set.items) delete day[i.id]
    d.adhkarLog[today] = day
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ADHKAR_SETS.map(s => (
            <button key={s.id} onClick={() => setSetId(s.id)}
              className={cx('rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors',
                setId === s.id ? 'border-accent bg-accentSoft text-accent' : 'border-line text-muted hover:text-fg')}>
              {lang === 'ar' ? s.titleAr : s.titleEn}
            </button>
          ))}
        </div>
        <button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={resetSet}><RotateCcw size={12} />{t('common.reset')}</button>
      </div>

      <Card className="p-4">
        <div className="flex items-center gap-4">
          <Ring value={pct} size={62} thickness={6} label={`${doneCount}/${set.items.length}`} />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold">{lang === 'ar' ? set.titleAr : set.titleEn}</p>
            <p className="text-[11px] muted">{lang === 'ar' ? set.subtitleAr : set.subtitleEn}</p>
            <Progress className="mt-2" value={pct} height={5} />
          </div>
          {pct === 100 && <Chip tone="good">{t('deen.completedToday')}</Chip>}
        </div>
      </Card>

      <div className="space-y-2.5">
        {set.items.map((item) => {
          const current = log[item.id] || 0
          const complete = current >= item.count
          const open = openIds.includes(item.id)
          return (
            <Card key={item.id} className={cx('overflow-hidden transition-colors', complete && 'border-accent/40')}>
              <div className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-[1.9]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{item.ar}</p>
                  {(open || lang !== 'ar') && <p className="mt-2 text-[11.5px] leading-relaxed muted">{item.en}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="chip-muted">{t('deen.source')}: {item.source}</span>
                    <button className="text-[10.5px] font-semibold text-accent" onClick={() => setOpenIds(o => o.includes(item.id) ? o.filter(x => x !== item.id) : [...o, item.id])}>
                      {open ? t('common.showLess') : t('common.showMore')}
                    </button>
                  </div>
                </div>
                <button onClick={() => tap(item.id, item.count)} aria-label={`${item.count}`}
                  className={cx('grid h-14 w-14 shrink-0 place-items-center rounded-2xl border text-center transition-all active:scale-95',
                    complete ? 'border-accent bg-accent text-accentInk' : 'border-line bg-surface2 text-fg')}>
                  {complete ? <Check size={20} /> : (
                    <span>
                      <span className="num block text-[15px] font-bold leading-none">{current}</span>
                      <span className="block text-[9px] opacity-70">/ {item.count}</span>
                    </span>
                  )}
                </button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
