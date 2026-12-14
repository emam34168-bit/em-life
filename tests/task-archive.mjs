import assert from 'node:assert/strict'
import { build } from 'esbuild'
const output = await build({ entryPoints: ['src/lib/taskArchive.ts'], bundle: true, format: 'esm', write: false })
const { archiveOtherTasks } = await import('data:text/javascript;base64,' + Buffer.from(output.outputFiles[0].text).toString('base64'))
const tasks = [{id:'keep',status:'done'}, {id:'other',status:'doing'}, {id:'new',status:'todo'}, {id:'old',archivedAt:'before'}]
const shown = new Set(['keep','other','old'])
archiveOtherTasks(tasks,'bad',shown,'now')
assert.equal(tasks[1].archivedAt,undefined)
archiveOtherTasks(tasks,'keep',shown,'now')
assert.equal(tasks[0].archivedAt,undefined)
assert.equal(tasks[0].status,'done')
assert.equal(tasks[1].archivedAt,'now')
assert.equal(tasks[1].status,'doing')
assert.equal(tasks[2].archivedAt,undefined)
assert.equal(tasks[3].archivedAt,'before')
console.log('PASS: keep selected, archive others, preserve existing data and new tasks')
const { archiveActionPlan } = await import('data:text/javascript;base64,' + Buffer.from(output.outputFiles[0].text).toString('base64'))
const sample = [
  { id: 'old', title: 'Earlier test', createdAt: '2026-12-14T16:01:00Z' },
  { id: 'keep', title: 'Keep me', due: '2026-12-14', category: 'freelance', createdAt: '2026-12-14T17:01:00Z' },
  { id: 'future', title: 'A new task', createdAt: '2026-12-14T19:01:00Z' },
]
const command = { keep_title: 'Keep me', keep_due: '2026-12-14', keep_category: 'freelance', created_at: '2026-12-14T18:07:00Z' }
const plan = archiveActionPlan(sample, command)
assert.deepEqual([...plan.shownIds], ['old', 'keep'])
assert.equal(plan.keepId, 'keep')
assert.equal(archiveActionPlan(sample, {...command, keep_title: 'Missing'}), undefined)
assert.equal(archiveActionPlan([...sample,{...sample[1],id:'dup'}], command), undefined)
console.log('PASS: authenticated focus action requires unique match and skips future tasks')
