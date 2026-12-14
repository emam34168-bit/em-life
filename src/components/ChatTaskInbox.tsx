import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { cloudInbox } from '../lib/cloudInboxClient'
import { mergeChatTasks, type CloudTask } from '../lib/chatInbox'
import { archiveActionPlan, archiveOtherTasks, type TaskArchiveAction } from '../lib/taskArchive'
import { useApp } from '../store'
import { Card, Field, Input, SectionHead } from './ui'

type Status = 'off' | 'checking' | 'signed-out' | 'synced' | 'paused'
const InboxContext = createContext<{ session: Session | null; status: Status }>({ session: null, status: 'off' })

export function ChatTaskInboxProvider({ children }: { children: React.ReactNode }) {
  const { ready, update, state } = useApp()
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<Status>(cloudInbox ? 'checking' : 'off')
  const snapshot = useRef(state)
  snapshot.current = state

  useEffect(() => {
    if (!cloudInbox) return
    const { data } = cloudInbox.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      setStatus(current ? 'checking' : 'signed-out')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id
  useEffect(() => {
    const client = cloudInbox
    if (!client || !uid || !ready) return
    let stopped = false, running = false
    const abort = new AbortController()
    const pull = async () => {
      if (running || stopped || document.visibilityState !== 'visible') return
      if (!navigator.onLine) { setStatus('paused'); return }
      running = true
      try {
        const [inbox, archive] = await Promise.all([
          client.from('em_chat_task_inbox').select('id,title,due,category,created_at')
            .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100).abortSignal(abort.signal),
          client.from('em_task_archive_actions').select('id,keep_title,keep_due,keep_category,created_at')
            .order('created_at', { ascending: false }).limit(50).abortSignal(abort.signal),
        ])
        const { data, error } = inbox
        if (stopped) return
        if (error || !data) { setStatus('paused'); return }
        const seen = new Set(snapshot.current.settings.chatInboxImported ?? [])
        const rows = (data as CloudTask[]).reverse().filter(row => !seen.has('chat:' + row.id))
        const previous = new Set(snapshot.current.settings.taskArchiveActionsApplied ?? [])
        const commands = ((archive.data ?? []) as TaskArchiveAction[]).reverse()
          .filter(command => !previous.has(command.id) &&
            (rows.length || archiveActionPlan(snapshot.current.tasks, command)))
        if (rows.length || commands.length) update(draft => {
          if (rows.length) mergeChatTasks(draft, rows)
          const applied = new Set(draft.settings.taskArchiveActionsApplied ?? [])
          for (const command of commands) {
            if (applied.has(command.id)) continue
            const plan = archiveActionPlan(draft.tasks, command)
            if (!plan) continue
            archiveOtherTasks(draft.tasks, plan.keepId, plan.shownIds, command.created_at)
            applied.add(command.id)
          }
          if (commands.length) draft.settings.taskArchiveActionsApplied = [...applied]
        })
        setStatus('synced')
      } catch { if (!stopped) setStatus('paused') }
      finally { running = false }
    }
    const timer = window.setInterval(pull, 20000)
    window.addEventListener('online', pull)
    document.addEventListener('visibilitychange', pull)
    void pull()
    return () => {
      stopped = true
      abort.abort()
      window.clearInterval(timer)
      window.removeEventListener('online', pull)
      document.removeEventListener('visibilitychange', pull)
    }
  }, [uid, ready, update])

  return <InboxContext.Provider value={{ session, status }}>{children}</InboxContext.Provider>
}

export function ChatTaskInboxSettings() {
  const client = cloudInbox
  const { lang } = useApp()
  const { session, status } = useContext(InboxContext)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signUp, setSignUp] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  if (!client) return null
  const l = (ar: string, en: string) => lang === 'ar' ? ar : en
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pending) return
    setMessage('')
    setPending(true)
    try {
      const args = { email: email.trim(), password }
      const response = signUp
        ? await client.auth.signUp({ ...args, options: { emailRedirectTo: new URL('.', document.baseURI).href } })
        : await client.auth.signInWithPassword(args)
      if (response.error) setMessage(l('الدخول ما تمش. راجع الإيميل وكلمة السر وتأكيد الحساب.', 'Sign-in could not complete. Check your credentials and email confirmation.'))
      else if (signUp && !response.data.session) setMessage(l('راجع بريدك لتأكيد الحساب، وبعدها ارجع سجّل دخول.', 'Confirm your account by email, then return here to sign in.'))
      setPassword('')
    } catch { setMessage(l('الاتصال مش متاح دلوقتي.', 'Connection unavailable.')) }
    finally { setPending(false) }
  }
  return (
    <Card className="p-5">
      <SectionHead title={l('مهام من الشات', 'Tasks from chat')} sub={l('تستقبل مهام جديدة فقط. مهامك القديمة ومصاريفك تفضل على الجهاز.', 'Receives new tasks only. Existing tasks and finances stay on your device.')} />
      {session ? (
        <>
          <p role="status" className="mb-3 text-sm">{status === 'synced' ? l('الاستقبال شغّال', 'Receiving tasks') : status === 'paused' ? l('الاستقبال متوقف مؤقتًا. المهام المحلية موجودة.', 'Receiving paused. Local tasks are still available.') : l('جارٍ التحقق', 'Checking')}</p>
          <button className="btn-ghost" onClick={async () => { await client.auth.signOut({ scope: 'local' }); setMessage('') }}>{l('خروج من استقبال المهام', 'Sign out of task inbox')}</button>
        </>
      ) : (
        <form className="space-y-3" data-em-update-block={pending || password.length > 0 ? "true" : undefined} onSubmit={submit}>
          <Field label={l('الإيميل', 'Email')}><Input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>
          <Field label={l('كلمة السر', 'Password')}><Input type="password" required minLength={8} autoComplete={signUp ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className="btn-primary">{signUp ? l('اعمل حساب', 'Create account') : l('سجّل دخول', 'Sign in')}</button>
            <button type="button" disabled={pending} className="btn-ghost" onClick={() => { setSignUp(!signUp); setMessage(''); setPassword('') }}>{signUp ? l('عندي حساب', 'I have an account') : l('أول مرة', 'First time')}</button>
          </div>
          {message && <p role="status" className="text-sm">{message}</p>}
        </form>
      )}
    </Card>
  )
}
