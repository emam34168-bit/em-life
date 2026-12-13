import React, { useMemo, useState } from 'react'
import { cx } from './ui'

const ACCENT = 'var(--accent)'

/* ---------- grouped bars: income vs expense ---------- */
export function GroupedBars({ data, labels, colors = ['#22C55E', '#EF4444'], height = 150 }: {
  data: { a: number; b: number }[]; labels: string[]; colors?: [string, string] | string[]; height?: number
}) {
  const W = 340, H = height, pad = { t: 10, b: 22, l: 0, r: 0 }
  const max = Math.max(1, ...data.flatMap(d => [d.a, d.b]))
  const bw = (W - pad.l - pad.r) / Math.max(1, data.length)
  const barW = Math.min(16, bw / 3)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" className="w-full" role="img" aria-label="income vs expenses">
      {data.map((d, i) => {
        const cx0 = pad.l + i * bw + bw / 2
        const ha = ((H - pad.t - pad.b) * d.a) / max
        const hb = ((H - pad.t - pad.b) * d.b) / max
        return (
          <g key={i}>
            <rect x={cx0 - barW - 1.5} y={H - pad.b - ha} width={barW} height={Math.max(1, ha)} rx={barW / 2.5}
              fill={colors[0]} opacity={0.95}>
              <animate attributeName="height" from="0" to={Math.max(1, ha)} dur="0.6s" fill="freeze" />
              <animate attributeName="y" from={H - pad.b} to={H - pad.b - ha} dur="0.6s" fill="freeze" />
            </rect>
            <rect x={cx0 + 1.5} y={H - pad.b - hb} width={barW} height={Math.max(1, hb)} rx={barW / 2.5}
              fill={colors[1]} opacity={0.9}>
              <animate attributeName="height" from="0" to={Math.max(1, hb)} dur="0.6s" fill="freeze" />
              <animate attributeName="y" from={H - pad.b} to={H - pad.b - hb} dur="0.6s" fill="freeze" />
            </rect>
            <text x={cx0} y={H - 6} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.55">{labels[i]}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- donut ---------- */
export function Donut({ slices, size = 150, thickness = 16, center, sub }: {
  slices: { label: string; value: number; color: string }[]; size?: number; thickness?: number; center?: string; sub?: string
}) {
  const total = slices.reduce((s, x) => s + x.value, 0)
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  let offset = 0
  const [hover, setHover] = useState<string | null>(null)
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
          {total > 0 && slices.map((s) => {
            const len = (s.value / total) * c
            const el = (
              <circle
                key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={s.color} strokeWidth={hover === s.label ? thickness + 3 : thickness}
                strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} strokeLinecap="butt"
                onMouseEnter={() => setHover(s.label)} onMouseLeave={() => setHover(null)}
                style={{ transition: 'stroke-width .18s' }}
              >
                <animate attributeName="stroke-dasharray" from={`0 ${c}`} to={`${len} ${c - len}`} dur="0.7s" fill="freeze" />
              </circle>
            )
            offset += len
            return el
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="num text-[15px] font-bold leading-tight">{center}</div>
            {sub && <div className="mt-0.5 text-[10px] muted">{sub}</div>}
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5">
        {slices.slice(0, 5).map(s => (
          <li key={s.label} className="flex items-center gap-2 text-[12px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="truncate">{s.label}</span>
            <span className="ms-auto num shrink-0 font-semibold">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- area line ---------- */
export function AreaLine({ points, labels, height = 130, color = ACCENT, format }: {
  points: number[]; labels: string[]; height?: number; color?: string; format?: (n: number) => string
}) {
  const W = 340, H = height, pad = { t: 12, b: 20, l: 0, r: 0 }
  const max = Math.max(1, ...points)
  const stepX = (W - pad.l - pad.r) / Math.max(1, points.length - 1)
  const y = (v: number) => H - pad.b - ((H - pad.t - pad.b) * v) / max
  const path = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${pad.l + i * stepX},${y(v)}`).join(' ')
  const area = `${path} L${pad.l + (points.length - 1) * stepX},${H - pad.b} L${pad.l},${H - pad.b} Z`
  const id = useMemo(() => 'g' + Math.random().toString(36).slice(2, 8), [])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" className="w-full" role="img">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map(f => (
        <line key={f} x1={0} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" strokeDasharray="3 5" strokeWidth="1" />
      ))}
      <path d={area} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <animate attributeName="stroke-dasharray" from="0 1200" to="1200 0" dur="0.9s" fill="freeze" />
      </path>
      {points.map((v, i) => (
        <g key={i}>
          <circle cx={pad.l + i * stepX} cy={y(v)} r="2.6" fill="var(--surface)" stroke={color} strokeWidth="1.6" />
          {labels[i] && i % Math.ceil(points.length / 7) === 0 && (
            <text x={pad.l + i * stepX} y={H - 5} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.5">{labels[i]}</text>
          )}
        </g>
      ))}
      {format && <text x={W - 2} y={pad.t + 4} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.5">{format(max)}</text>}
    </svg>
  )
}

/* ---------- progress ring ---------- */
export function Ring({ value, size = 96, thickness = 9, color = ACCENT, label, sub }: {
  value: number; size?: number; thickness?: number; color?: string; label?: React.ReactNode; sub?: string
}) {
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="num text-[15px] font-bold leading-none">{label ?? `${Math.round(pct)}%`}</div>
          {sub && <div className="mt-1 text-[10px] muted">{sub}</div>}
        </div>
      </div>
    </div>
  )
}

/* ---------- tiny bars for habit week ---------- */
export function MiniBars({ values, max, color = ACCENT, labels }: { values: number[]; max: number; color?: string; labels?: string[] }) {
  return (
    <div className="flex items-end gap-1.5" style={{ height: 40 }}>
      {values.map((v, i) => {
        const h = Math.max(3, (Math.min(v, max) / Math.max(1, max)) * 36)
        return (
          <div key={i} className="flex flex-1 flex-col items-center gap-1" title={`${v}`}>
            <div className="w-full rounded-[3px] transition-all duration-500" style={{ height: h, background: v > 0 ? color : 'var(--line)', opacity: v > 0 ? 1 : 0.7 }} />
            {labels && <span className="text-[8px] muted">{labels[i]}</span>}
          </div>
        )
      })}
    </div>
  )
}

export function Sparkline({ values, color = ACCENT, height = 32 }: { values: number[]; color?: string; height?: number }) {
  const W = 100, max = Math.max(1, ...values)
  const step = W / Math.max(1, values.length - 1)
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${i * step},${height - (v / max) * (height - 4) - 2}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  )
}

export function BarList({ rows, format }: { rows: { label: string; value: number; color: string }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <ul className="space-y-2.5">
      {rows.map(r => (
        <li key={r.label}>
          <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />
              <span className="truncate">{r.label}</span>
            </span>
            <span className="num shrink-0 font-semibold">{format(r.value)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface2">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-3 text-[11px] muted')}>
      {items.map(i => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: i.color }} />{i.label}
        </span>
      ))}
    </div>
  )
}
