import type { AppState, ISODate, WorkoutSession } from '../types'

/** Total weight moved in one session: reps × weight, summed. */
export function sessionVolume(w: WorkoutSession): number {
  return w.exercises.reduce((sum, ex) => sum + ex.sets.reduce((s, st) => s + st.reps * st.weight, 0), 0)
}

export const sessionSetCount = (w: WorkoutSession) => w.exercises.reduce((s, ex) => s + ex.sets.length, 0)

/**
 * A habit can be marked "auto" — then a logged gym session or football match for
 * a day completes it, and removing the log clears it again. Manual habits are
 * never touched.
 */
export function syncFitnessHabits(d: AppState, kind: 'gym' | 'football', date: ISODate) {
  const logged = kind === 'gym'
    ? d.workouts.some(w => w.date === date)
    : d.matches.some(m => m.date === date)
  for (const h of d.habits) {
    if (h.auto !== kind) continue
    if (logged) h.days[date] = Math.max(h.days[date] || 0, h.target)
    else delete h.days[date]
  }
}
