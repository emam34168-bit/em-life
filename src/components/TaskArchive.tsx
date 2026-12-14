import React, { useEffect, useRef, useState } from 'react'
import { Archive, Filter, RotateCcw } from 'lucide-react'
import { useApp } from '../store'
import { useRouter } from '../router'
import { archiveOtherTasks } from '../lib/taskArchive'
import { Modal, cx } from './ui'

export default function TaskArchive() {
  const { state, update, lang } = useApp()
  const { route, navigate } = useRouter()
  const [mode, setMode] = useState<'keep' | 'archive' | null>(null)
  const [keepId, setKeepId] = useState('')
  const handled = useRef('')
  const restoreAllLabel = (n: number) => lang === 'ar' ? 'الأرشيف (' + n + ')' : 'Archive (' + n + ')'
  const l = (ar: string, en: string) => lang === 'ar' ? ar : en
  const active = state.tasks.filter(task => !task.archivedAt)
  const archived = state.tasks.filter(task => task.archivedAt)

  useEffect(() => {
    const target = route.params.get('keep')
    if (!target) return
    const fingerprint = route.params.toString()
    if (handled.current === fingerprint) return
    handled.current = fingerprint
    const date = route.params.get('due')
    const found = state.tasks.filter(task => !task.archivedAt && task.title === target && (!date || task.due === date))
    setKeepId(found.length === 1 ? found[0].id : '')
    setMode('keep')
  }, [route.params, state.tasks])

  const close = () => {
    setMode(null)
    setKeepId('')
    if (route.params.has('keep')) navigate('/tasks', { replace: true })
    handled.current = ''
  }

  const chosen = active.find(task => task.id === keepId)
  const otherCount = chosen ? active.length - 1 : 0
  const archive = () => {
    if (!chosen || !otherCount) return
    const ids = new Set(active.map(task => task.id))
    const at = new Date().toISOString()
    update(draft => { archiveOtherTasks(draft.tasks, chosen.id, ids, at) })
    close()
  }

  return (
    <>
      {active.length > 1 && <button type="button" className="btn-ghost" onClick={() => { setKeepId(''); setMode('keep') }}><Filter size={16} />{l('خلّي مهمة واحدة', 'Keep one task')}</button>}
      {archived.length > 0 && <button type="button" className="btn-ghost" onClick={() => setMode('archive')}><Archive size={16} />{restoreAllLabel(archived.length)}</button>}
      <Modal open={mode !== null} onClose={close} title={mode === 'archive' ? l('أرشيف المهام', 'Task archive') : l('خلّي مهمة واحدة', 'Keep one task')}
        footer={mode === 'keep' ? <button type="button" className="btn-primary" disabled={!chosen || otherCount === 0} onClick={archive}>
          <Archive size={17} />{l('أرشف الباقي', 'Archive the others')}{chosen && otherCount > 0 ? ` (${otherCount})` : ''}
        </button> : undefined}>
        {mode === 'keep' ? <>
          <p className="mb-3 text-sm muted">{l('اختار المهمة اللي تفضل ظاهرة. الباقي هيروح الأرشيف من غير ما يتمسح.', 'Choose the task to keep visible. The others go to the archive without deleting anything.')}</p>
          <div className="max-h-[45dvh] space-y-2 overflow-y-auto">
            {active.map(task => <label key={task.id} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm', keepId === task.id ? 'border-accent bg-accentSoft' : 'border-line')}>
              <input type="radio" name="keep-existing-task" checked={keepId === task.id} onChange={() => setKeepId(task.id)} />
              <span className="min-w-0 break-words">{task.title}</span>
            </label>)}
          </div>
        </> : <div className="max-h-[50dvh] divide-y divide-line overflow-y-auto">
          {archived.length === 0 && <p className="text-sm muted">{l('الأرشيف فاضي.', 'The archive is empty.')}</p>}
          {archived.map(task => <div key={task.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0 break-words text-sm">{task.title}</span>
            <button type="button" className="btn-ghost shrink-0" onClick={() => update(draft => {
              const item = draft.tasks.find(x => x.id === task.id)
              if (item) delete item.archivedAt
            })}><RotateCcw size={14} />{l('رجّع', 'Restore')}</button>
          </div>)}
        </div>}
      </Modal>
    </>
  )
}
