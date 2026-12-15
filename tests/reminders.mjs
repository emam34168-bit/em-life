import assert from 'node:assert/strict'
import { build } from 'esbuild'
const out = await build({ entryPoints: ['src/lib/reminderPlan.ts'], bundle: true, format: 'esm', write: false })
const { planReminders, reminderDefaults, notificationChanges } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
const now = new Date('2026-12-15T08:30:00')
const state = {
  settings: { lang: 'ar' }, tasks: [
    { id: 'task1', title: 'Secret task', status: 'todo', due: '2026-12-15', time: '11:15' },
    { id: 'untimed', status: 'todo', due: '2026-12-15' },
    { id: 'done', status: 'done', due: '2026-12-15', time: '11:15' },
    { id: 'archived', status: 'todo', archivedAt: now.toISOString(), due: '2026-12-15' },
    { id: 'past', status: 'todo', due: '2026-12-15', time: '08:00' },
    { id: 'invalid', status: 'todo', due: '2026-12-35', time: '11:15' },
  ], events: [{ id: 'event1', date: '2026-12-15', start: '10:30', title: 'Private appointment' }]
}
assert.deepEqual(planReminders(state, now), [])
state.settings.reminders = { ...reminderDefaults, tasks: true, events: true, morning: true, evening: true }
const plans = planReminders(state, now)
assert.deepEqual(plans.map(p => p.key), ['task:untimed','event:event1','task:task1','morning','evening'])
assert.deepEqual(plans[4].daily, { hour: 18, minute: 0 })
assert.equal(plans[2].at.getHours(), 11)
assert.equal(plans[2].at.getMinutes(), 15)
assert.ok(!JSON.stringify(plans).includes('Private appointment') && !JSON.stringify(plans).includes('Secret task'))
const unrelated = { id: 1550000000, extra: {} }
const first = notificationChanges(plans, [unrelated])
assert.equal(first.schedule.length, 5)
assert.equal(new Set(first.schedule.map(n => n.id)).size, 5)
assert.ok(first.schedule.every(n => n.id !== unrelated.id))
const repeated = notificationChanges(plans, [unrelated, ...first.schedule])
assert.deepEqual(repeated, { schedule: [], obsolete: [] })
state.tasks[0].time = '11:45'
state.events = []
state.settings.reminders.morning = false
const edited = notificationChanges(planReminders(state, now), [unrelated, ...first.schedule])
assert.equal(edited.schedule.length, 1)
assert.equal(edited.schedule[0].schedule.at.getMinutes(), 45)
assert.deepEqual(edited.obsolete.map(n => n.id), first.schedule.slice(1, 4).map(n => n.id))
const off = notificationChanges([], [unrelated, ...first.schedule])
assert.equal(off.obsolete.length, 5)
assert.ok(!off.obsolete.find(n => n.id === unrelated.id))
console.log('PASS: opt-in, local times, private previews, recurring adhkar, and rescheduling without duplicates')
