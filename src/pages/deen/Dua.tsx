import React, { useState } from 'react'
import { Bookmark, BookmarkCheck, CalendarHeart, Quote } from 'lucide-react'
import { useApp, useToday } from '../../store'
import { DUAS, duaOfDay, verseOfDay } from '../../data/duas'
import { Card, Chip, SectionHead, cx } from '../../components/ui'

export default function Dua() {
  const { state, t, lang, update } = useApp()
  const today = useToday()
  const daily = duaOfDay(today)
  const verse = verseOfDay(today)
  const [filter, setFilter] = useState<'all' | 'saved'>('all')
  const favorites = state.duas.favorites
  const list = filter === 'saved' ? DUAS.filter(d => favorites.includes(d.id)) : DUAS

  const toggleFav = (id: string) => update(d => {
    d.duas.favorites = d.duas.favorites.includes(id) ? d.duas.favorites.filter(x => x !== id) : [...d.duas.favorites, id]
  })

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute inset-0 pattern-islamic opacity-60" />
        <div className="relative">
          <p className="label flex items-center gap-1.5"><CalendarHeart size={12} /> {t('deen.dua')} · {t('common.today')}</p>
          <p className="mt-3 text-[19px] leading-[2]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{daily.ar}</p>
          <p className="mt-2 text-[12px] leading-relaxed muted">{daily.en}</p>
          <div className="mt-3 flex items-center gap-2">
            <Chip tone="muted">{daily.source}</Chip>
            <button className={cx('chip', favorites.includes(daily.id) ? 'chip-accent' : 'chip-muted')} onClick={() => toggleFav(daily.id)}>
              {favorites.includes(daily.id) ? <BookmarkCheck size={11} /> : <Bookmark size={11} />}
              {favorites.includes(daily.id) ? t('deen.savedDua') : t('deen.saveDua')}
            </button>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button onClick={() => setFilter('all')} className={cx('rounded-xl px-3 py-1.5 text-[11.5px] font-semibold', filter === 'all' ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>{t('common.all')}</button>
          <button onClick={() => setFilter('saved')} className={cx('rounded-xl px-3 py-1.5 text-[11.5px] font-semibold', filter === 'saved' ? 'bg-accent text-accentInk' : 'bg-surface2 text-muted')}>
            {t('deen.favorites')} <span className="num opacity-70">{favorites.length}</span>
          </button>
        </div>
        <p className="text-[10.5px] muted">{t('deen.privacy')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {list.map(d => (
          <Card key={d.id} className="flex flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-semibold">{lang === 'ar' ? d.titleAr : d.titleEn}</p>
              <button onClick={() => toggleFav(d.id)} className="icon-btn h-7 w-7" aria-label={t('deen.saveDua')}>
                {favorites.includes(d.id) ? <BookmarkCheck size={15} className="text-accent" /> : <Bookmark size={15} />}
              </button>
            </div>
            <p className="mt-3 flex-1 text-[15px] leading-[2]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{d.ar}</p>
            <p className="mt-2 text-[11px] leading-relaxed muted">{d.en}</p>
            <div className="mt-3 border-t border-line pt-2">
              <span className="text-[10px] font-semibold text-accent">{d.source}</span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <SectionHead title={t('deen.verseOfDay')} sub={verse.ref} />
        <Quote size={18} className="text-accent/60" />
        <p className="mt-2 text-[18px] leading-[2]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{verse.ar}</p>
        <p className="mt-2 text-[12px] muted">{verse.en}</p>
      </Card>
    </div>
  )
}
