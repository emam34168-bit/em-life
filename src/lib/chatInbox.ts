import type { AppState, Task } from '../types'

export type CloudTask = {
  id: string
  title: string
  due: string | null
  category: Task['category']
  created_at: string
}

export function mergeChatTasks(state: AppState, rows: CloudTask[]) {
  const seen = new Set(state.settings.chatInboxImported ?? [])
  for (const row of rows) {
    const id = 'chat:' + row.id
    if (seen.has(id)) continue
    seen.add(id)
    const title = row.title.trim()
    const due = row.due ?? undefined
    const duplicate = state.tasks.some(task =>
      task.id === id || (task.title.trim() === title && task.due === due && task.category === row.category))
    if (duplicate) continue
    state.tasks.push({
      id, title, due, category: row.category, createdAt: row.created_at,
      priority: 'medium', status: 'todo', recurring: 'none', subtasks: [], order: state.tasks.length,
    })
  }
  state.settings.chatInboxImported = [...seen]
}
