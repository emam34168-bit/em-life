# EM Life

A personal life-management app: money, work, time and deen in one place.
React + TypeScript + Tailwind, installable as a PWA, works fully offline.

**Phase 1 scope.** Everything below is implemented and stores real data on the device.
Cloud sync, push notifications, native builds, the AI assistant and PDF/Excel export are
deliberately not in this build (see [Later phases](#later-phases)).

---

## Repo layout

```
index.html            app entry
src/
  pages/              one file per section (Dashboard, Finance, Fitness, …)
  components/         UI kit, charts, app shell
  lib/                dates, prayer maths, hijri, money formatting, IndexedDB, sync seam
  data/               adhkar and dua text with their sources
  store.tsx           app state, persistence, i18n, toasts
public/               manifest, service worker, icons, bundled Cairo + Inter woff2
supabase/schema.sql   tables and row-level security for the cloud phase (not used yet)
.github/workflows/    builds and publishes to GitHub Pages on push
```

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # type-check + bundle into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

Node 18+ is required. No environment variables, no API keys, no backend.

## Put it online

The build is a static site: no server, no database, no API keys, nothing to configure.
All asset paths are relative, so the **same build works at a domain root and under a
sub-path** such as `https://<your-username>.github.io/<repo>/`. No `base` edits needed.

### GitHub Pages, from a new repo

1. On GitHub, create a **new empty repository** (no README, no .gitignore, no license).
2. In this folder, run these five commands with your own repo URL:

   ```bash
   git init -b main
   git add .
   git commit -m "EM Life phase 1"
   git remote add origin https://github.com/<your-username>/<repo>.git
   git push -u origin main
   ```

3. In the repo on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   That is the only setting to change.
4. The workflow in `.github/workflows/deploy.yml` builds the app and publishes it on every
   push to `main`. The first run takes about a minute; the live URL appears at the top of the
   Actions run and under **Settings → Pages**.
5. Open that URL on your phone and install it:
   - **iPhone (Safari)** — Share → *Add to Home Screen*
   - **Android (Chrome)** — menu → *Install app*

Once opened one time it keeps working with no connection: the service worker
(`public/sw.js`) caches the app shell, fonts and icons.

### Other hosts

- **Vercel** — import the repo, framework preset *Vite*, build `npm run build`, output `dist`.
- **Netlify** — build `npm run build`, publish directory `dist`.
- Any static host or web server: upload the contents of `dist/`.

### About a public repo

The repo holds code only. Your records never leave your phone: everything is stored in the
browser's IndexedDB on the device, and nothing is uploaded anywhere. The sample data the app
offers on first run is invented for the demo and can be cleared in one tap in Settings.
If the repo is private, GitHub Pages needs a paid GitHub plan, and a Pages site is publicly
readable even when the repo is private — fine here, because the site contains no personal data.

## What is in phase 1

| Section | What works |
| --- | --- |
| Dashboard | Greeting, Hijri date, balance, income/expenses, budget bar, daily allowance, today's tasks, bills, deadlines, active projects, leave balance, next prayer countdown, habits, goals, Quran. Widgets can be hidden, reordered and resized (Customize). |
| Finance | Multiple accounts (cash / bank / InstaPay / wallet), income, expenses, transfers (never counted as income), categories (13 default + custom), monthly and per-category budgets, budget alerts at 50/75/90/100%, savings goals, search and filters, charts (6-month comparison, category donut, daily trend). |
| Tasks | List, board (drag and drop) and calendar views, priorities, due dates, subtasks, recurring tasks, today / upcoming / overdue / done filters, Pomodoro timer, productivity score. |
| Work & freelance | Clients, projects with the 9-stage pipeline, briefs, deliverables checklist, reference links, revision count, hours log, payments and outstanding balance, value per hour. |
| Bills | Electricity, water, gas, internet, mobile, rent, credit card, loan, subscriptions; monthly/yearly cost totals; payment history; next cycle created automatically when you mark a bill paid; 7/3/1/0-day reminders. |
| Attendance | Check-in/check-out, hours, late/early/overtime, monthly report, annual leave balance, leave types (annual, sick, casual, unpaid, WFH), Egyptian public holidays, estimated salary deduction from your policy. |
| Deen | Prayer times computed on-device for Cairo (Egyptian General Authority method, adjustable by city/coordinates and per-prayer minutes), live countdown, prayer tracker with monthly history, Qibla compass, Ramadan countdown, white days and Monday/Thursday fasting flags, adhkar with counters and sources, tasbeeh with vibration and saved totals, duas with sources and favourites, Quran goal and bookmarks, zakat calculator. |
| Fitness | **Gym:** log a session with exercises, sets, reps and weight, reusable workout templates, a weekly plan per day, personal bests per exercise, sessions per week against a target, notes. **Football:** log his own matches (date, time, location, duration, who he played with, goals, assists) plus a weekly recurring slot that shows in the calendar. Both feed the calendar and the habit streak, and roll up into the dashboard's weekly activity widget. |
| Goals & habits | Goals by category with progress, habits with daily check-in, streaks, best streak, 7-day bars, monthly completion. A habit can be set to complete itself from gym or football logs. |
| Calendar | Month / week / day / agenda, combining tasks, project deadlines, bills, leave, gym sessions, football (logged matches and the weekly slot), events, Islamic occasions, holidays and (optionally) prayer times. |
| Settings | Language (EN/AR with full RTL), dark/light, currency, Hijri offset, work policy, prayer location and method, budget alerts, JSON backup export/import, demo data, clear all data. |

Everything is bilingual. Arabic switches the whole layout to RTL and uses Cairo; English uses Inter.
Both fonts are bundled locally, so typography survives offline.

## Data and privacy

- All records live in **IndexedDB** on the device (with a localStorage mirror as fallback).
- There is no account, no server call, no analytics and no hard-coded key.
- **Settings → Data** exports a JSON backup and restores it. Clearing data wipes the device.
- Demo data is clearly labelled: it is only loaded if you choose *Explore with sample data*
  during setup or press *Load sample data* in Settings, and *Clear all data* removes it.

## Architecture

```
src/
  types.ts            domain model (single source of truth for every record)
  store.tsx           app state, persistence, i18n and toasts (React context)
  router.tsx          tiny hash router
  i18n.ts             English + Arabic dictionaries
  lib/
    db.ts             IndexedDB wrapper (no dependencies)
    sync.ts           SyncAdapter interface: LocalAdapter today, SupabaseAdapter seam for phase 2
    derive.ts         all money, attendance, habit, prayer and calendar calculations
    prayer.ts         solar prayer-time maths + Qibla (verified against aladhan.com, Egyptian method, ±1 min)
    hijri.ts          Umm al-Qura Hijri conversion, occasions, Egyptian holidays
    dates.ts          Africa/Cairo timezone helpers (DST-safe)
    format.ts         currency / number formatting per locale
    seed.ts           labelled demo dataset
  components/         UI kit, SVG charts, app shell (sidebar + bottom nav)
  pages/              one file per section, plus pages/deen/* for the Islamic tabs
public/               manifest, service worker, EM monogram icons, bundled fonts
supabase/schema.sql   database schema + row-level security for phase 2
```

Charts are hand-built SVG (no chart library), so they render identically offline and in screenshots.

## Later phases

Not in this build, on purpose:

1. **Supabase auth and cloud sync** — the seam exists (`src/lib/sync.ts`, `supabase/schema.sql`);
   nothing pretends to sync today.
2. **Push notifications** — no service-worker push, no native FCM. In-app alerts only
   (budget thresholds, bills due, overdue tasks, unpaid projects, low leave).
3. **Capacitor iOS/Android builds** and Adhan audio.
4. **AI assistant** (Egyptian Arabic + English commands over your own data).
5. **PDF / Excel / CSV exports** and the invoice generator.

Also deferred inside existing sections: receipt/invoice attachments, loans and debt ledgers,
recurring transactions, Google Calendar OAuth, PIN/biometric lock, Surah-level Quran tracking.

## Notes on the religious content

Adhkar and duas carry their collection (Bukhari, Muslim, Abu Dawud, Tirmidhi, Ibn Majah,
Ibn Hibban) and Quran references carry surah:ayah. No wording or reference is invented; where
scholars differ on grading, the collection is named without claiming a grade. Prayer times are
calculated locally — check them against your local mosque for the day.
