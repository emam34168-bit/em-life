import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, X } from 'lucide-react'
import { useApp } from '../store'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('card', className)} {...rest}>{children}</div>
}

export function SectionHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="h2">{title}</h2>
        {sub && <p className="mt-0.5 text-[12px] muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {sub && <p className="mt-1 text-[13px] muted">{sub}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  )
}

export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx(
        'relative w-full overflow-hidden bg-surface border border-line shadow-lift animate-pop',
        'rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col',
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
      )}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3.5 flex items-center justify-end gap-2 safe-bottom">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, hint, error, children, className }: { label?: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-[12px] font-medium muted">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] muted">{hint}</span>}
      {error && <span className="mt-1 block text-[11px] text-danger">{error}</span>}
    </label>
  )
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx('input', props.className)} />
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx('input min-h-[80px] resize-y', props.className)} />
}

export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={cx('input', props.className)}>{children}</select>
      <ChevronDown size={16} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 muted" />
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: React.ReactNode }[]; className?: string
}) {
  return (
    <div className={cx('inline-flex items-center gap-1 rounded-xl bg-surface2 p-1 border border-line', className)}>
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-all',
            value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg',
          )}
          aria-pressed={value === o.value}
        >
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  )
}

export function Progress({ value, tone = 'accent', className, height = 8 }: { value: number; tone?: 'accent' | 'danger' | 'warn' | 'good'; className?: string; height?: number }) {
  const color = tone === 'danger' ? '#EF4444' : tone === 'warn' ? '#F59E0B' : tone === 'good' ? '#22C55E' : 'var(--accent)'
  return (
    <div className={cx('w-full overflow-hidden rounded-full bg-surface2', className)} style={{ height }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full border transition-colors',
        checked ? 'bg-accent border-accent' : 'bg-surface2 border-line')}
    >
      <span className={cx('absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all', checked ? 'start-[22px]' : 'start-0.5')}
        style={{ height: 18, width: 18, top: 2, insetInlineStart: checked ? 22 : 2 }} />
    </button>
  )
}

export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      {icon && <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-surface2 text-muted">{icon}</div>}
      <p className="text-[14px] font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-[34ch] text-[12.5px] muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stat({ label, value, sub, tone = 'default', icon }: { label: string; value: string; sub?: React.ReactNode; tone?: 'default' | 'good' | 'danger' | 'warn'; icon?: React.ReactNode }) {
  const color = tone === 'good' ? 'text-good' : tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn' : 'text-fg'
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        {icon && <span className="muted">{icon}</span>}
        <span className="label truncate">{label}</span>
      </div>
      <p className={cx('num mt-1 truncate text-[20px] font-bold tracking-tight sm:text-[22px]', color)}>{value}</p>
      {sub && <div className="mt-1 text-[11.5px] muted">{sub}</div>}
    </div>
  )
}

export function Chip({ children, tone = 'muted', className }: { children: React.ReactNode; tone?: 'muted' | 'accent' | 'danger' | 'warn' | 'good'; className?: string }) {
  const cls = tone === 'accent' ? 'chip-accent' : tone === 'danger' ? 'chip-danger' : tone === 'warn' ? 'chip-warn' : tone === 'good' ? 'chip-good' : 'chip-muted'
  return <span className={cx(cls, className)}>{children}</span>
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  const id = useId()
  return (
    <span className="inline-flex items-center gap-2">
      <button
        id={id} type="button" role="checkbox" aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] border transition-colors',
          checked ? 'bg-accent border-accent text-accentInk' : 'border-line bg-surface2')}
      >
        {checked && <Check size={12} strokeWidth={3} />}
      </button>
      {label && <label htmlFor={id} className="cursor-pointer text-[13px]">{label}</label>}
    </span>
  )
}

export function Toaster() {
  const { toasts } = useApp()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6">
      {toasts.map(t => (
        <div key={t.id} className={cx(
          'pointer-events-auto animate-pop rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium shadow-lift backdrop-blur',
          t.tone === 'danger' ? 'border-danger/30 bg-danger/15 text-danger'
            : t.tone === 'warn' ? 'border-warn/30 bg-warn/15 text-warn'
            : 'border-line bg-surface text-fg',
        )}>{t.text}</div>
      ))}
    </div>
  )
}

export function ConfirmHost() {
  const { askState, answerAsk, t } = useApp()
  if (!askState) return null
  return (
    <Modal open onClose={() => answerAsk(false)} title={t('common.confirm')}
      footer={<>
        <button className="btn-ghost" onClick={() => answerAsk(false)}>{t('common.cancel')}</button>
        <button className="btn-primary" onClick={() => answerAsk(true)}>{t('common.confirm')}</button>
      </>}>
      <p className="text-[13.5px]">{askState.message}</p>
    </Modal>
  )
}

export function useLocalModal(initial = false) {
  const [open, setOpen] = useState(initial)
  return { open, show: () => setOpen(true), hide: () => setOpen(false), setOpen }
}

export function DrawerTabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line pb-px no-scrollbar">
      {tabs.map(tb => (
        <button key={tb.value} onClick={() => onChange(tb.value)}
          className={cx('relative shrink-0 px-3 py-2 text-[13px] font-semibold transition-colors',
            value === tb.value ? 'text-fg' : 'text-muted hover:text-fg')}>
          {tb.label}
          {typeof tb.count === 'number' && <span className="ms-1.5 rounded-full bg-surface2 px-1.5 py-0.5 text-[10px] muted">{tb.count}</span>}
          {value === tb.value && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  )
}

export function MoneyInput({ value, onChange, currency, placeholder }: { value: string; onChange: (v: string) => void; currency: string; placeholder?: string }) {
  return (
    <div className="relative">
      <input
        type="number" inputMode="decimal" min="0" step="any"
        value={value} placeholder={placeholder ?? '0'}
        onChange={e => onChange(e.target.value)}
        className="input pe-14 num text-[16px] font-semibold"
      />
      <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold muted">{currency}</span>
    </div>
  )
}

export function IconBadge({ icon, color, size = 34 }: { icon: React.ReactNode; color?: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-xl"
      style={{ width: size, height: size, background: (color || '#3DF0A5') + '1f', color: color || 'var(--accent)' }}>
      {icon}
    </span>
  )
}

export function SwipeRow({ children }: { children: React.ReactNode }) {
  return <div className="group relative">{children}</div>
}

export function useClickOutside<T extends HTMLElement>(onOut: () => void) {
  const ref = useRef<T | null>(null)
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOut() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onOut])
  return ref
}
