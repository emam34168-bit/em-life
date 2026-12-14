const dayMs = 86400000

function dayNumber(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN
  const t = Date.parse(iso + 'T00:00:00Z')
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== iso) return NaN
  return t / dayMs
}

export function gymStreak(days: string[], today: string) {
  const now = dayNumber(today)
  const checked = new Set(days.map(dayNumber).filter(n => Number.isFinite(n) && n <= now))
  let current = 0, longest = 0, run = 0, previous = -Infinity
  const markedToday = checked.has(now)
  for (let d = markedToday ? now : now - 1; checked.has(d); d--) current++
  for (const d of [...checked].sort((a, b) => a - b)) {
    run = previous === d - 1 ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = d
  }
  return { markedToday, current, longest, total: checked.size }
}

export function markGymToday(days: string[], date: string) {
  return Number.isFinite(dayNumber(date)) && !days.includes(date) ? [...days, date] : days
}
