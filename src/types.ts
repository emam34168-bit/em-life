import type { ReminderSettings } from './lib/reminderPlan'

export type ID = string
export type Lang = 'en' | 'ar'
export type Theme = 'dark' | 'light'
export type ISODate = string // YYYY-MM-DD
export type ISODateTime = string // full ISO string

/* ---------- money ---------- */
export type AccountType = 'cash' | 'bank' | 'instapay' | 'wallet'
export interface Account {
  id: ID
  name: string
  type: AccountType
  openingBalance: number
  color: string
  archived?: boolean
  createdAt: ISODateTime
}

export type TxType = 'income' | 'expense' | 'transfer'
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
export interface Transaction {
  id: ID
  type: TxType
  amount: number
  date: ISODate
  accountId: ID
  toAccountId?: ID
  categoryId?: ID
  note?: string
  recurring?: Recurrence
  createdAt: ISODateTime
}

export interface Category {
  id: ID
  key: string
  nameEn: string
  nameAr: string
  color: string
  icon: string
  kind: 'expense' | 'income'
  custom?: boolean
}

export interface Budget {
  id: ID
  month: string // YYYY-MM
  categoryId: ID | null // null = whole month
  amount: number
}

export interface SavingsGoal {
  id: ID
  name: string
  target: number
  saved: number
  accountId?: ID
  deadline?: ISODate
  kind: 'goal' | 'emergency'
}

/* ---------- tasks ---------- */
export type Priority = 'low' | 'medium' | 'high'
export type TaskStatus = 'todo' | 'doing' | 'done'
export interface Subtask { id: ID; title: string; done: boolean }
export interface Task {
  id: ID
  title: string
  notes?: string
  category: 'personal' | 'work' | 'freelance'
  priority: Priority
  status: TaskStatus
  archivedAt?: ISODateTime
  statusBeforeDone?: 'todo' | 'doing'
  recursFrom?: ID
  due?: ISODate
  time?: string
  projectId?: ID
  subtasks: Subtask[]
  recurring: Recurrence
  order: number
  createdAt: ISODateTime
  completedAt?: ISODateTime
}

/* ---------- work ---------- */
export interface Client {
  id: ID
  name: string
  company?: string
  email?: string
  phone?: string
  notes?: string
  createdAt: ISODateTime
}

export type ProjectStatus =
  | 'brief' | 'research' | 'progress' | 'internal' | 'client'
  | 'revisions' | 'approved' | 'delivered' | 'paid'

export interface Deliverable { id: ID; title: string; done: boolean }
export interface ProjectLink { id: ID; label: string; url: string }
export interface WorkSession { id: ID; date: ISODate; minutes: number; note?: string }
export interface ProjectPayment { id: ID; amount: number; date: ISODate; note?: string }

export interface Project {
  id: ID
  name: string
  clientId?: ID
  type: 'fulltime' | 'freelance'
  status: ProjectStatus
  brief?: string
  deadline?: ISODate
  price: number
  revisions: number
  deliverables: Deliverable[]
  links: ProjectLink[]
  hours: WorkSession[]
  payments: ProjectPayment[]
  notes?: string
  archived?: boolean
  createdAt: ISODateTime
}

/* ---------- bills ---------- */
export type BillKind =
  | 'electricity' | 'water' | 'gas' | 'internet' | 'mobile' | 'rent'
  | 'credit' | 'loan' | 'subscription' | 'other'

export interface BillPayment { id: ID; date: ISODate; amount: number }
export interface Bill {
  id: ID
  name: string
  kind: BillKind
  amount: number
  dueDate: ISODate
  recurrence: 'monthly' | 'yearly' | 'once'
  active: boolean
  notes?: string
  history: BillPayment[]
  createdAt: ISODateTime
}

/* ---------- attendance & leave ---------- */
export type DayType = 'office' | 'wfh' | 'leave' | 'holiday' | 'weekend'
export type LeaveType = 'annual' | 'sick' | 'casual' | 'unpaid' | 'wfh'
export interface AttendanceDay {
  id: ID
  date: ISODate
  checkIn?: string // HH:mm
  checkOut?: string
  type: DayType
  note?: string
}
export interface Leave {
  id: ID
  type: LeaveType
  from: ISODate
  to: ISODate
  days: number
  note?: string
  createdAt: ISODateTime
}

/* ---------- deen ---------- */
export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export type PrayerLog = Record<string, Partial<Record<PrayerName, boolean>>>
export interface AdhkarLog { [date: string]: { [itemId: string]: number } }
export interface TasbeehState { count: number; target: number; total: number; lastAt?: string }
export interface QuranState {
  goalPerDay: number
  log: Record<string, number> // pages per date
  bookmarks: { id: ID; surah: string; ayah?: string; note?: string }[]
  surahProgress: Record<string, boolean>
}
export interface DuaState { favorites: string[] }

/* ---------- goals & habits ---------- */
export type GoalCategory = 'financial' | 'career' | 'learning' | 'fitness' | 'religious'
export interface Goal {
  id: ID
  title: string
  category: GoalCategory
  target: number
  current: number
  unit: string
  deadline?: ISODate
  notes?: string
  createdAt: ISODateTime
}
export interface Habit {
  id: ID
  title: string
  icon: string
  target: number
  unit: string
  color: string
  days: Record<string, number> // date -> value
  /** completed automatically when a matching fitness log exists for the day */
  auto?: 'gym' | 'football'
  createdAt: ISODateTime
}

/* ---------- calendar ---------- */
export type EventKind = 'meeting' | 'personal' | 'reminder'
export interface CalEvent {
  id: ID
  title: string
  date: ISODate
  start?: string
  end?: string
  kind: EventKind
  notes?: string
}

/* ---------- fitness ---------- */
export interface ExerciseSet { reps: number; weight: number }
export interface WorkoutExercise { id: ID; name: string; sets: ExerciseSet[] }
export interface WorkoutSession {
  id: ID
  date: ISODate
  start?: string // HH:mm
  minutes: number
  name?: string
  templateId?: ID
  exercises: WorkoutExercise[]
  notes?: string
  createdAt: ISODateTime
}
export interface TemplateExercise { id: ID; name: string; sets: number; reps: number; weight: number }
export interface WorkoutTemplate {
  id: ID
  name: string
  exercises: TemplateExercise[]
  createdAt: ISODateTime
}
export interface FootballMatch {
  id: ID
  date: ISODate
  time?: string // HH:mm
  location: string
  minutes: number
  playedWith?: string
  goals: number
  assists: number
  notes?: string
  createdAt: ISODateTime
}
/** his regular weekly game */
export interface FootballSlot { weekday: number; time: string; location: string; playedWith?: string }
export interface FitnessSettings {
  weeklyTarget: number // gym sessions per week
  weeklyPlan: Record<string, string> // weekday index (0=Sun) -> what he trains
  football: FootballSlot | null
}

/* ---------- settings ---------- */
export interface WorkPolicy {
  companyName: string
  start: string // HH:mm
  end: string
  days: number[] // 0=Sun .. 6=Sat
  weekend: number[]
  annualLeave: number
  salary: number
  graceMinutes: number
  dailyHours: number
  overtimeRate: number // multiplier
}
export interface PrayerSettings {
  city: string
  country: string
  lat: number
  lon: number
  method: 'egyptian' | 'mwl' | 'umm' | 'isna'
  adjustments: Record<PrayerName, number>
  remindersBefore: number[]
  salawatEnabled: boolean
  salawatInterval: number
}
export interface Settings {
  reminders?: ReminderSettings
  gymStreakDays?: ISODate[]
  chatInboxImported?: string[]
  taskArchiveActionsApplied?: string[]
  name: string
  lang: Lang
  theme: Theme
  currency: string
  hijriOffset: number
  work: WorkPolicy
  prayer: PrayerSettings
  monthlyBudget: number
  budgetAlerts: boolean
  fitness: FitnessSettings
  onboarded: boolean
  dashboard: DashboardConfig
}
export interface WidgetCfg { id: string; visible: boolean; size: 'half' | 'full'; order: number }
export interface DashboardConfig { widgets: WidgetCfg[] }

/* ---------- root state ---------- */
export interface AppState {
  version: number
  meta: { createdAt: ISODateTime; updatedAt: ISODateTime; lastSyncAt?: ISODateTime }
  settings: Settings
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  savings: SavingsGoal[]
  tasks: Task[]
  clients: Client[]
  projects: Project[]
  bills: Bill[]
  attendance: AttendanceDay[]
  leaves: Leave[]
  prayerLog: PrayerLog
  adhkarLog: AdhkarLog
  tasbeeh: TasbeehState
  quran: QuranState
  duas: DuaState
  goals: Goal[]
  habits: Habit[]
  events: CalEvent[]
  workouts: WorkoutSession[]
  templates: WorkoutTemplate[]
  matches: FootballMatch[]
  focus: { date: ISODate; sessions: number; minutes: number }[]
}
