import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_TASK_INBOX_URL
const key = import.meta.env.VITE_TASK_INBOX_PUBLISHABLE_KEY
export const cloudInbox = url && typeof key === 'string' && key.startsWith('sb_publishable_')
  ? createClient(url, key, {
    auth: {
      storage: window.sessionStorage,
      storageKey: 'em-life-task-inbox-session',
      flowType: 'pkce',
      detectSessionInUrl: true,
    },
  })
  : null
