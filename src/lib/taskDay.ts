import type { Task, TaskStatus } from '../types'
import { addDays, addMonths, todayISO, uid } from './dates'

export function tasksForDate(tasks: Task[], date: string) {
  return tasks.filter(task => {
    if (task.archivedAt) return false
    if (task.due) return task.due === date
    const created = new Date(task.createdAt)
    return Number.isFinite(+created) && todayISO(created) === date
  }).sort((a, b) => a.order - b.order)
}

export function setTaskStatus(tasks: Task[], id: string, status: TaskStatus, now = new Date()) {
  const task = tasks.find(x => x.id === id)
  if (!task || task.status === status) return
  if (status === 'done') task.statusBeforeDone = task.status === 'doing' ? 'doing' : 'todo'
  task.status = status
  task.completedAt = status === 'done' ? now.toISOString() : undefined
  if (status !== 'done' || task.recurring === 'none' || !task.due) return
  const due = task.recurring === 'monthly' ? addMonths(task.due, 1) : addDays(task.due, task.recurring === 'weekly' ? 7 : 1)
  if (tasks.some(x => x.recursFrom === task.id && x.due === due)) return
  tasks.push({
    ...task, id: uid(), status: 'todo', statusBeforeDone: undefined, completedAt: undefined, due,
    recursFrom: task.id, createdAt: now.toISOString(),
    subtasks: task.subtasks.map(s => ({ ...s, done: false })),
  })
}
