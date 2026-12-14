import React, { useMemo, useState } from 'react'
import {
  Activity, Bell, CalendarDays, ChevronRight, CircleDollarSign, ClipboardList, Dumbbell, LayoutDashboard,
  ListChecks, Moon, MoreHorizontal, Plus, Settings, Sun, Wallet, Briefcase, Clock3, Sparkles, X, Zap,
} from 'lucide-react'
import { useApp, useNow, useToday } from '../store'
import { useRouter } from '../router'
import { alerts, prayerInfo, prayerNameKey } from '../lib/derive'
import { fmtDateFull, fmtClock, nowInTz, todayISO } from '../lib/dates'
import { hijriLabel } from '../lib/hijri'
import { cx, Modal } from './ui'

export interface NavItem { path: string; key: Parameters<ReturnType<typeof useApp>['t']>[0]; icon: React.ReactNode }

export const NAV: NavItem[] = [
  { path: '/', key: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
  { path: '/finance', key: 'nav.finance', icon: <Wallet size={18} /> },
  { path: '/tasks', key: 'nav.tasks', icon: <ListChecks size={18} /> },
  { path: '/work', key: 'nav.work', icon: <Briefcase size={18} /> },
  { path: '/bills', key: 'nav.bills', icon: <CircleDollarSign size={18} /> },
  { path: '/attendance', key: 'nav.attendance', icon: <Clock3 size={18} /> },
  { path: '/fitness', key: 'nav.fitness', icon: <Activity size={18} /> },
  { path: '/deen', key: 'nav.deen', icon: <Moon size={18} /> },
  { path: '/goals', key: 'nav.goals', icon: <Dumbbell size={18} /> },
  { path: '/calendar', key: 'nav.calendar', icon: <CalendarDays size={18} /> },
]

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="grid place-items-center rounded-xl bg-surface2 border border-line" style={{ width: size, height: size }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 100 50" aria-hidden>
        <g fill="var(--accent)">
          <rect x="2" y="2" width="7" height="46" rx="3.5" />
          <rect x="2" y="2" width="26" height="7" rx="3.5" />
          <rect x="2" y="21.5" width="26" height="7" rx="3.5" />
          <rect x="2" y="41" width="26" height="7" rx="3.5" />
          <rect x="38" y="2" width="7" height="46" rx="3.5" />
          <rect x="81" y="2" width="7" height="46" rx="3.5" />
          <path d="M41 5 L60 30 L79 5 L79 14 L60 40 L41 14 Z" />
        </g>
      </svg>
    </span>
  )
}

function NavLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const { t } = useApp()
  return (
    <button onClick={onClick}
      className={cx('group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors',
        active ? 'bg-accentSoft text-accent' : 'text-muted hover:bg-surface2 hover:text-fg')}>
      <span className={cx(active ? 'text-accent' : 'text-muted group-hover:text-fg')}>{item.icon}</span>
      <span className="truncate">{t(item.key)}</span>
      {active && <span className="ms-auto h-1.5 w-1.5 rounded-full bg-accent" />}
    </button>
  )
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { state, t, lang, dir, setTheme, setLang } = useApp()
  const { route, navigate } = useRouter()
  const today = useToday()
  const now = useNow(30000)
  const [moreOpen, setMoreOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)

  const isActive = (p: string) => (p === '/' ? route.path === '/' : route.path.startsWith(p))
  const list = useMemo(() => alerts(state, today, lang), [state, today, lang])
  const prayer = prayerInfo(state, now, today)
  const next = prayer.next
  const dark = state.settings.theme === 'dark'
  const tzNow = nowInTz(now)
  const hour = tzNow.h
  const greetingKey = hour < 5 ? 'dash.greeting.night' : hour < 12 ? 'dash.greeting.morning' : hour < 17 ? 'dash.greeting.afternoon' : hour < 22 ? 'dash.greeting.evening' : 'dash.greeting.night'
  const name = state.settings.name

  const mobileNav = [NAV[0], NAV[1], NAV[2], NAV[9]]

  const quickActions: { label: string; to: string; icon: React.ReactNode }[] = [
    { label: t('fin.addTx'), to: '/finance?new=tx', icon: <Wallet size={18} /> },
    { label: t('tasks.add'), to: '/tasks?new=task', icon: <ListChecks size={18} /> },
    { label: t('bills.add'), to: '/bills?new=bill', icon: <CircleDollarSign size={18} /> },
    { label: t('cal.addEvent'), to: '/calendar?new=event', icon: <CalendarDays size={18} /> },
    { label: t('work.addProject'), to: '/work?new=project', icon: <Briefcase size={18} /> },
    { label: t('att.requestLeave'), to: '/attendance?new=leave', icon: <Clock3 size={18} /> },
    { label: t('goals.addHabit'), to: '/goals?new=habit', icon: <Dumbbell size={18} /> },
    { label: t('fitness.logSession'), to: '/fitness?new=gym', icon: <Activity size={18} /> },
  ]

  return (
    <div className="min-h-screen bg-bg" dir={dir}>
      {/* sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[244px] flex-col border-e border-line bg-surface/60 px-3 py-4 backdrop-blur lg:flex">
        <div className="flex items-center gap-2.5 px-2 pb-5">
          <Logo />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold leading-tight">{t('app.name')}</p>
            <p className="truncate text-[12px] muted">{name || t('app.tagline')}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV.map(item => <NavLink key={item.path} item={item} active={isActive(item.path)} onClick={() => navigate(item.path)} />)}
        </nav>
        <div className="mt-2 space-y-1 border-t border-line pt-2">
          <NavLink item={{ path: '/settings', key: 'nav.settings', icon: <Settings size={18} /> }} active={isActive('/settings')} onClick={() => navigate('/settings')} />
          <div className="flex items-center gap-1 px-1 pt-1">
            <button className="icon-btn" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={t('common.theme')}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button className="btn-ghost h-9 flex-1 justify-center px-2 text-[11.5px]" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
        </div>
      </aside>

      {/* mobile header */}
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur safe-top lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <Logo size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight">
              {t(greetingKey)}{name ? `, ${name}` : ''}
            </p>
            <p className="truncate text-[12px] muted">{fmtDateFull(today, lang)} · {hijriLabel(today, lang, state.settings.hijriOffset)}</p>
          </div>
          <button className="icon-btn relative" onClick={() => setAlertsOpen(true)} aria-label={t('alert.title')}>
            <Bell size={18} />
            {list.length > 0 && <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-danger" />}
          </button>
          <button className="icon-btn" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={t('common.theme')}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <main className="lg:ps-[244px]">
        <div className="mx-auto w-full max-w-[900px] min-w-0 px-4 pb-28 pt-4 sm:px-6 lg:pb-10 lg:pt-7">
          {/* desktop top strip */}
          <div className="mb-4 hidden items-center justify-between gap-4 lg:flex">
            <div className="flex items-center gap-2 text-[12px] muted">
              <span className="chip-accent"><Sparkles size={12} /> {t('settings.syncLocal')}</span>
              <span>·</span>
              <span>{fmtDateFull(today, lang)}</span>
              <span>·</span>
              <span>{hijriLabel(today, lang, state.settings.hijriOffset)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5 text-[11.5px]">
                <Moon size={13} className="text-accent" />
                <span className="muted">{t(prayerNameKey(next.name))}</span>
                <span className="num font-semibold">{fmtClock(next.at, lang)}</span>
              </div>
              <button className="btn-ghost relative" onClick={() => setAlertsOpen(true)}>
                <Bell size={15} />{list.length > 0 && <span className="rounded-full bg-danger/15 px-1.5 text-[10px] font-bold text-danger">{list.length}</span>}
              </button>
              <button className="btn-primary" onClick={() => setQuickOpen(true)}><Plus size={15} />{t('common.add')}</button>
            </div>
          </div>
          {children}
        </div>
      </main>

      {/* mobile bottom nav */}
      <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur safe-bottom lg:hidden">
        <div className="mx-auto flex max-w-xl items-stretch justify-between gap-1 px-2 pb-2 pt-2">
          {mobileNav.map(item => (
            <button key={item.path} onClick={() => navigate(item.path)}
              className={cx('flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-colors',
                isActive(item.path) ? 'bg-accentSoft text-accent' : 'text-muted')}>
              {item.icon}
              <span className="truncate">{t(item.key)}</span>
            </button>
          ))}
          <button onClick={() => setMoreOpen(true)} className={cx('flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold',
            ['/work', '/bills', '/attendance', '/fitness', '/deen', '/goals', '/settings'].some(isActive) ? 'text-accent' : 'text-muted')}>
            <MoreHorizontal size={18} />
            <span>{t('nav.more')}</span>
          </button>
        </div>
        <button onClick={() => setQuickOpen(true)}
          className="absolute -top-6 end-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent text-accentInk shadow-lift active:scale-95 transition-transform"
          aria-label={t('dash.quickAdd')}>
          <Plus size={22} />
        </button>
      </nav>

      {/* more sheet */}
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title={t('nav.more')}>
        <div className="grid grid-cols-2 gap-2">
          {NAV.filter(item => !mobileNav.includes(item)).concat([{ path: '/settings', key: 'nav.settings', icon: <Settings size={18} /> }]).map(item => (
            <button key={item.path} onClick={() => { setMoreOpen(false); navigate(item.path) }}
              className="flex items-center gap-2.5 rounded-xl border border-line bg-surface2/50 px-3 py-3 text-[13px] font-medium">
              <span className="text-accent">{item.icon}</span>{t(item.key)}
              <ChevronRight size={14} className="ms-auto muted rtl:rotate-180" />
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? <Sun size={15} /> : <Moon size={15} />}{t('common.theme')}</button>
          <button className="btn-ghost flex-1" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'العربية'}</button>
        </div>
      </Modal>

      {/* quick add */}
      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title={t('dash.quickAdd')}>
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map(a => (
            <button key={a.to} onClick={() => { setQuickOpen(false); navigate(a.to) }}
              className="flex items-center gap-2.5 rounded-xl border border-line bg-surface2/50 px-3 py-3 text-[13px] font-medium hover:border-accent/40">
              <span className="text-accent">{a.icon}</span>{a.label}
            </button>
          ))}
        </div>
      </Modal>

      {/* alerts */}
      <Modal open={alertsOpen} onClose={() => setAlertsOpen(false)} title={t('alert.title')}>
        {list.length === 0 ? (
          <div className="py-6 text-center">
            <Zap size={22} className="mx-auto mb-2 text-accent" />
            <p className="text-[13px] muted">{t('common.empty')}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map(a => (
              <li key={a.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface2/40 px-3 py-2.5">
                <span className={cx('mt-1 h-2 w-2 shrink-0 rounded-full',
                  a.tone === 'danger' ? 'bg-danger' : a.tone === 'warn' ? 'bg-warn' : 'bg-accent')} />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold">{a.title}</p>
                  <p className="text-[11.5px] muted">{a.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  )
}
