import type { AppState } from '../types'
import { saveState } from './db'

/**
 * Sync layer seam.
 *
 * Phase 1 ships the local adapter only: every change is written to IndexedDB
 * immediately, so the app is fully usable offline and with no account.
 * A cloud adapter (Supabase) implements the same three methods and can be
 * dropped in without touching any page or store code — see README and
 * supabase/schema.sql.
 */
export interface SyncAdapter {
  readonly id: string
  readonly online: boolean
  push(state: AppState): Promise<void>
  pull(since?: string): Promise<AppState | null>
  status(): Promise<{ pending: number; lastSyncAt?: string }>
}

export class LocalAdapter implements SyncAdapter {
  readonly id = 'local'
  readonly online = false
  async push(state: AppState) {
    await saveState(state)
  }
  async pull() {
    return null
  }
  async status() {
    return { pending: 0 }
  }
}

/**
 * Placeholder for phase 2. It is deliberately not wired into the UI yet:
 * without credentials the app must not pretend to sync.
 */
export class SupabaseAdapter implements SyncAdapter {
  readonly id = 'supabase'
  readonly online = true
  constructor(private readonly config: { url: string; anonKey: string }) {}
  async push(_state: AppState) {
    throw new Error('Supabase sync is not configured in phase 1')
  }
  async pull(_since?: string) {
    return null
  }
  async status() {
    return { pending: 0 }
  }
}

export const syncAdapter: SyncAdapter = new LocalAdapter()

/** Coalesce writes so a burst of edits results in a single IndexedDB write. */
export function createPersister(adapter: SyncAdapter) {
  let timer: number | undefined
  let pending: AppState | null = null
  let inFlight: Promise<void> = Promise.resolve()
  const flush = () => {
    if (pending) {
      const snapshot = pending
      pending = null
      inFlight = inFlight.catch(() => {}).then(() => adapter.push(snapshot))
    }
    return inFlight
  }
  return {
    save(state: AppState) {
      pending = state
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(flush, 250)
    },
    async flushNow() {
      if (timer) window.clearTimeout(timer)
      await flush()
    },
  }
}
