import type { Task } from '../types'

export function archiveOtherTasks(tasks: Task[], keepId: string, shownIds: Set<string>, now: string) {
  if (!tasks.some(task => task.id === keepId && !task.archivedAt && shownIds.has(task.id))) return
  for (const task of tasks) {
    if (task.id !== keepId && shownIds.has(task.id) && !task.archivedAt) task.archivedAt = now
  }
}

export type TaskArchiveAction = {
  id: string
  keep_title: string
  keep_due: string
  keep_category: Task['category']
  created_at: string
}

export function archiveActionPlan(tasks: Task[], command: TaskArchiveAction) {
  const matching = tasks.filter(t => !t.archivedAt && t.title === command.keep_title &&
    t.category === command.keep_category && t.due === command.keep_due)
  const cutoff = Date.parse(command.created_at)
  if (matching.length !== 1 || !Number.isFinite(cutoff)) return
  const keep = matching[0]
  // Scope the batch to tasks that already existed when the command was queued.
  const shown = tasks.filter(t => !t.archivedAt && (t.id === keep.id || Date.parse(t.createdAt) <= cutoff))
  return { keepId: keep.id, shownIds: new Set(shown.map(task => task.id)) }
}
