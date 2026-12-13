import React, { useState } from 'react'
import { BookMarked, BookOpen, Plus, Trash2 } from 'lucide-react'
import { useApp, useToday } from '../../store'
import { addDays, fmtDate } from '../../lib/dates'
import { verseOfDay } from '../../data/duas'
import { Card, Chip, EmptyState, Field, Input, Modal, Progress, SectionHead, cx } from '../../components/ui'
import { MiniBars, Ring } from '../../components/charts'
import { uid } from '../../lib/dates'

export default function Quran() {
  const { state, t, lang, update, notify } = useApp()
  const today = useToday()
  const [bmOpen, setBmOpen] = useState(false)
  const [surah, setSurah] = useState('')
  const [ayah, setAyah] = useState('')
  const pages = state.quran.log[today] || 0
  const goal = state.quran.goalPerDay
  const verse = verseOfDay(today)
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i - 13)
    return { date: d, pages: state.quran.log[d] || 0 }
  })
  const monthPages = Object.entries(state.quran.log).filter(([d]) => d.slice(0, 7) === today.slice(0, 7)).reduce((s, [, v]) => s + v, 0)

  const addPages = (n: number) => update(d => {
    d.quran.log[today] = Math.max(0, (d.quran.log[today] || 0) + n)
  })

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="label">{t('deen.quranGoal')}</p>
              <p className="num mt-1 text-[30px] font-bold leading-none">{pages}<span className="ms-1 text-[14px] font-medium muted">/ {goal}</span></p>
              <p className="mt-1.5 text-[11.5px] muted">{t('deen.pagesToday')} · {monthPages} {t('common.thisMonth').toLowerCase()}</p>
              <div className="mt-3 flex gap-1.5">
                {[1, 2, 5, 10].map(n => (
                  <button key={n} className="btn-ghost px-2.5 py-1.5 text-[11.5px]" onClick={() => addPages(n)}>+{n}</button>
                ))}
                <button className="btn-ghost px-2.5 py-1.5 text-[11.5px]" onClick={() => addPages(-1)}>−1</button>
              </div>
            </div>
            <Ring value={goal ? (pages / goal) * 100 : 0} size={104} thickness={9} label={`${Math.min(100, Math.round(goal ? (pages / goal) * 100 : 0))}%`} sub={t('common.progress')} />
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] muted">
              <span>{t('goals.week')}</span><span>{t('deen.quran')}</span>
            </div>
            <MiniBars values={last14.map(x => x.pages)} max={Math.max(goal, ...last14.map(x => x.pages))}
              labels={last14.map(x => fmtDate(x.date, lang, { day: 'numeric' }))} />
          </div>
        </Card>

        <Card className="p-5">
          <SectionHead title={t('deen.verseOfDay')} sub={verse.ref} />
          <p className="text-[17px] leading-[2]" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>{verse.ar}</p>
          <p className="mt-2 text-[11.5px] muted">{verse.en}</p>
          <Field className="mt-4" label={t('deen.quranGoal')}>
            <Input type="number" min="1" value={String(goal)} onChange={e => update(d => { d.quran.goalPerDay = Math.max(1, Number(e.target.value) || 1) })} />
          </Field>
        </Card>
      </div>

      <Card className="p-5">
        <SectionHead title={t('deen.bookmark')} action={<button className="btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => setBmOpen(true)}><Plus size={13} />{t('common.add')}</button>} />
        {state.quran.bookmarks.length === 0 ? <EmptyState title={t('common.empty')} icon={<BookMarked size={18} />} /> : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {state.quran.bookmarks.map(b => (
              <li key={b.id} className="flex items-center gap-2.5 rounded-xl bg-surface2/50 px-3 py-2.5">
                <BookOpen size={14} className="text-accent" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium">{b.surah}{b.ayah ? ` · ${b.ayah}` : ''}</p>
                  {b.note && <p className="truncate text-[10.5px] muted">{b.note}</p>}
                </div>
                <button className="icon-btn h-7 w-7 hover:text-danger" onClick={() => update(d => { d.quran.bookmarks = d.quran.bookmarks.filter(x => x.id !== b.id) })} aria-label={t('common.delete')}><Trash2 size={12} /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={bmOpen} onClose={() => setBmOpen(false)} title={t('deen.bookmark')}
        footer={<><button className="btn-ghost" onClick={() => setBmOpen(false)}>{t('common.cancel')}</button>
          <button className="btn-primary" onClick={() => {
            if (!surah.trim()) return
            update(d => d.quran.bookmarks.push({ id: uid(), surah: surah.trim(), ayah: ayah.trim() || undefined }))
            setSurah(''); setAyah(''); setBmOpen(false); notify(t('common.saved'))
          }}>{t('common.save')}</button></>}>
        <div className="space-y-3">
          <Field label="Surah"><Input value={surah} onChange={e => setSurah(e.target.value)} placeholder="Al-Kahf" /></Field>
          <Field label="Ayah"><Input value={ayah} onChange={e => setAyah(e.target.value)} placeholder="1" /></Field>
        </div>
      </Modal>
    </div>
  )
}
