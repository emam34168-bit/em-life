import assert from 'node:assert/strict'
import { mergeChatTasks } from '../src/lib/chatInbox.ts'

const one = { id: 'first', title: 'Design draft', due: '2026-12-14', category: 'freelance', created_at: '2026-12-14T00:00:00Z' }
const data = { settings: {}, tasks: [], transactions: [{ id: 'do-not-touch' }] }
mergeChatTasks(data, [one])
assert.equal(data.tasks[0].id, 'chat:first')
assert.equal(data.tasks[0].due, one.due)
data.tasks[0].status = 'in_progress'
mergeChatTasks(data, [one])
assert.equal(data.tasks.length, 1)
assert.equal(data.tasks[0].status, 'in_progress')
data.tasks.length = 0
mergeChatTasks(data, [one])
assert.equal(data.tasks.length, 0, 'do not re-create a deleted task')
data.tasks.push({ id: 'local', title: one.title, due: one.due, category: one.category, status: 'done' })
mergeChatTasks(data, [{ ...one, id: 'second' }])
assert.equal(data.tasks.length, 1, 'reuse previously saved drafts')
assert.equal(data.tasks[0].status, 'done')
assert.deepEqual(data.transactions, [{ id: 'do-not-touch' }])
console.log('PASS: import, repeat, deletion, duplicate, local status and finance preservation')
