# AGENTS.md — working on PulseTrack

Guidance for AI coding agents and new contributors. Read this before changing code. `CLAUDE.md` points here; keep this file the single source of truth.

## What this is

PulseTrack is a client-only React 18 + Vite PWA for tracking workouts. There is **no backend, no accounts, no environment variables**. All user data lives in the browser's `localStorage`, so every change to how data is read or written can lose real people's history. Treat storage code with care.

Deployed as static files (Netlify; `netlify.toml` builds `npm run build` → `dist/`; the SPA fallback is `public/_redirects` so hand-uploaded `dist/` folders work too).

## Commands

| Command | What it does | When |
| --- | --- | --- |
| `npm ci` | Install exact dependencies from `package-lock.json` | First run, CI |
| `npm run dev` | Vite dev server on http://localhost:5173 | Local work |
| `npm test` | Node's built-in test runner over `tests/*.test.js` | Before every commit |
| `npm run lint` | ESLint over `src/**` (except `src/components/ui`); unused variables and React hook dependencies are errors | Before every commit |
| `npm run build` | Production build into `dist/` | Before every commit |
| `npm run preview` | Serve `dist/` locally | Checking the PWA / service worker |

CI (`.github/workflows/ci.yml`) runs `npm ci`, `lint`, `test`, `build` on pushes to `main` and on PRs. All of these must pass. Use **npm only** (there is no pnpm/yarn lockfile).

Node version: see `.nvmrc` (Node 22 or 24 LTS).

## Layout

```text
src/
  main.jsx                 Entry: registers /sw.js, renders <App/>
  App.jsx                  Routes (/, /stats, /settings, /medals), dark mode, root error boundary
  components/
    AppErrorBoundary.jsx   Last-resort error screen; "Download my data" saves a restorable backup
    layout/AppLayout.jsx   Header + mobile bottom nav (no back button by design)
    tracker/               Weekly tracker: SportTrackerRow, SessionDialog, CostTracker, swipe
    stats/                 Stats page widgets (cards, charts, distance, goals, records)
    medals/                Medal UI; medals/three/ is the lazy-loaded three.js renderer
    settings/              Settings widgets
    ui/                    shadcn/ui-style primitives (not linted; keep close to upstream)
  hooks/                   useToday, useLongPress, use-mobile
  lib/                     Pure logic + storage hooks (see below)
  pages/                   WeeklyTracker, Stats, Settings, MedalGuide (/medals: every medal and its status), PageNotFound
public/
  sw.js                    Service worker (offline cache)
  manifest.json, icons/    PWA metadata; icons/icon.svg is THE app icon (header uses it too)
  medals/*.webp            Pre-rendered medal posters: one per medal + metal. After changing medals or their 3D designs,
                           run npm run render:medals against the dev server (needs Playwright; set
                           PULSETRACK_PLAYWRIGHT_MODULE to an install outside the app). A test fails if a poster is missing.
tests/                     node:test unit tests for src/lib
scripts/                   Playwright browser checks + medal poster renderer (manual)
```

### Pure logic vs. React

Put calculations in `src/lib/*.js` as **pure functions with relative imports** (`./dates.js`) so `node --test` can import them without Vite. The `@/` alias only works inside Vite, so any module that tests import must not use `@/` (directly or transitively). Hooks and components may use `@/`.

Key modules:

| Module | Responsibility |
| --- | --- |
| `lib/useWorkoutLogs.js` | Workout log state + persistence (`workout_tracker_logs`) |
| `lib/logValidation.js` | `sanitizeLogs`, `isValidLogDate`, `mergeLogs` — used on load and on backup restore |
| `lib/storageKeys.js` | `STORAGE_KEYS`: the one list of localStorage keys (hooks, backup, error screen all use it) |
| `lib/backup.js` | Backup file format: `buildBackup`, `parseBackup` (v1 array or v2 object), `planRestore` (replace / merge), `applyWrites` (all-or-nothing restore) |
| `lib/trackingMetrics.js` | What sessions log (none / distance / time / reps): `cleanTracking` (migrates old `trackDistance`), `metricFor(settings, sport)`, `tracksDistance` |
| `lib/settingsValidation.js` | `cleanGoalHistories`, `cleanCostTracker` — settings cleaned on load and on restore |
| `lib/storage.js` | `readJSON` / `writeJSON` — **always** use these; `writeJSON` never throws and toasts on failure. Only exception: `useSports` reads the raw string for `useSyncExternalStore` |
| `lib/trackerSports.js`, `lib/sportFilter.js` | Tracker rows (collapse / hide / remove) and the Stats multi-sport filter |
| `lib/useStorageSync.js` | Reload state when another tab changes or clears storage |
| `lib/useAppSettings.js` | Preferences, weekly goal history, excluded weeks (`toggleExcludedWeek(sport, week, otherSports)`, `removeExcludedWeek`) |
| `lib/excludedWeeks.js` | Week keys and per-sport "leave this week out of averages": `exclusionsFrom(settings)`, `isWeekExcluded(ex, sport, week)`, `logsForAverages`, `toggleSportWeek` |
| `lib/sessionInteractions.js` | Tap/hold intent on tracker days, `sessionsForDay` |
| `lib/weeklyDistances.js`, `distanceRecords.js`, `recordStreaks.js`, `currentDailyStreak.js` | Stats maths |
| `lib/medals/guide.js` | `GUIDE_SECTIONS` / `medalGuide`: how the all-medals page groups and counts medals (a test fails if a medal is missing) |
| `lib/medals/catalog.js`, `evaluateMedals.js` | Medal definitions, award evaluation (derived from logs, never stored) and `medalLevels` (a medal's sibling tiers; add new tiered medals to `LEVEL_SERIES`) |
| `lib/subscriptionComparison.js`, `useCostTracker.js` | Subscription cost tracking |
| `hooks/useToday.js` | Local "today" (yyyy-MM-dd) that rolls over at midnight — use it instead of `new Date()` in render (pass it to helpers such as `rangeCutoff(key, today)`) |

## Data model (localStorage)

| Key | Shape |
| --- | --- |
| `workout_tracker_logs` | `Array<{ id: string, exercise: string, date: "YYYY-MM-DD", distance: number \| null (metres), minutes?: number, reps?: number, created_date: ISO string, highlighted?: boolean, excludePayment?: boolean }>` |
| `pulsetrack_app_settings` | `{ trackingMetric: "none" \| "distance" \| "time" \| "reps", sportMetrics: { [sport]: metric }, showSessionHighlights, sessionHighlightColor, statsSportFilter: "all" \| string[] /* older data: one sport name */, weeklyDistanceGoals: { [sport]: [{ value, effectiveFrom }] }, workoutsChartRange, distanceChartRange, excludedWeeks: string[] /* Monday keys, all sports (older setting) */, sportExcludedWeeks: { [sport]: string[] /* Monday keys */ } }` |
| `pulsetrack_cost_tracker` | `{ view, open, sports: [{ id, sport, sessionCost, yearlyCost, startDate, endDate, history: [...] }] }` |
| `pulsetrack_tracker_sports` | `Array<{ id, sport, collapsed?: true, hidden?: true }>` — rows shown on the tracker (`lib/trackerSports.js`) |
| `pulsetrack_custom_sports` | `string[]` |

Rules:

- **Several sessions of the same sport on the same day are valid** (e.g. two swims). Never deduplicate by sport + date. Use `sessionsForDay` to list them. The tracker day cell stays the same size and shows `N×` in place of the checkmark, with one distance input per session stacked below; the Options dialog edits each session.
- **Backups** (Settings) are `{ app: "PulseTrack", version: 2, exportedAt, logs, settings: { appSettings, costTracker, trackerSports, customSports } }`. Version 1 backups are a bare array of logs and must keep restoring. When you add a new storage key, add it to `STORAGE_KEYS` so it is backed up, and decide how `planRestore` merges it.
- Restore **replace** overwrites logs and every settings section present in the file. **Merge** adds logs whose `id` isn't present and unions custom sports and excluded weeks (both lists); other settings are left alone.
- Everything is validated on load, because old data, hand-edited files and broken backups all reach the same loaders. Logs: `loadLogs` → `sanitizeLogs` (invalid date, missing id or non-string sport is dropped; `created_date` is kept a string). Settings: excluded weeks must be real days and are snapped to Monday; goal entries need a positive number and a real date (`cleanGoalHistories`); subscriptions need an id and sport, and bad dates become `""` (`cleanCostTracker`). Bad values must be dropped or defaulted, never crash a render.
- `parseBackup` refuses backups whose `version` is newer than `BACKUP_VERSION`, and also accepts the crash screen's older raw download (raw localStorage strings keyed by storage key).
- Adding a field: give it a default in the loader so old data keeps working. Never rename or remove a stored key without a migration.
- **Tracking metric:** each sport logs the metric from `metricFor(settings, sport)` (its own `sportMetrics` entry, else `trackingMetric`). Each metric has its own log field (`distance`, `minutes`, `reps`), so switching never loses data. Old settings with `trackDistance` are migrated on load. Distance stats show when `tracksDistance(settings)`.
- Medals are computed from logs on every render; don't store them.
- Tracker rows are only a view: removing, hiding or collapsing one never touches logs. At least one row stays visible (`cleanTrackerSports`, `setTrackerFlag`, `removeTrackerRow`).
- The Stats filter is "all" or a list of sports (`lib/sportFilter.js`); choosing none or every sport means "all". One sport gets its own goal, best session and medal scope; several sports are combined and the weekly goal is hidden.
- Excluded weeks are **per sport** (`sportExcludedWeeks`); the older `excludedWeeks` list still means "all sports" and is kept as is (no migration guess). A log is left out of averages when its week is excluded for its sport. In the weekly distance average a week drops out entirely only when it is excluded for every sport in view; otherwise only the excluded sports' distance leaves it.
- Excluded weeks only affect **averages** (Avg / Week sessions, Avg / Session distance, weekly distance average, per-sport averages). Totals, bests, records, charts, streaks and medals still include them. Excluded weeks are toggled from session Options and listed in Settings (`settings/ExcludedWeeksSettings`) so a week with no sessions left can still be included again.

## Conventions and gotchas

- **Dates:** store and compare local calendar days as `"yyyy-MM-dd"` strings built with `date-fns` `format`. Never use `toISOString().slice(0, 10)` for a user's date — it is UTC and is off by a day for part of every day in non-UTC timezones. Weeks run Monday–Sunday (`weekStartsOn: 1`).
- **Writes:** go through `writeJSON` inside the state updater pattern already used by the hooks. Don't call `localStorage.setItem` directly.
- **Today in components:** never build `new Date()` during render — it goes stale past midnight in a long-lived PWA and, as a `useMemo` dependency, recomputes on every render. Derive dates from `useToday()` (memoised `parseISO(today)` when you need a `Date`). Event handlers may use `new Date()`.
- **Objects keyed by sport name:** sport names are user text, and names like `constructor` or `__proto__` are built into every plain object. Read with `ownValue` and write with `setOwn` (`lib/objects.js`), or use a `Map` / `Object.create(null)`.
- **Generated HTML** (e.g. the Excel export) must pass user text through `escapeHtml`.
- **Money inputs** go through `cleanMoney`. Currency is AED and is hard-coded.
- **Service worker** (`public/sw.js`): hashed `/assets/*` are cache-first and pruned when a new build's `index.html` arrives; medal images are stale-while-revalidate; everything else is network-first. Bump `CACHE_NAME` only when the strategy itself changes.
- **Layout:** `html { scrollbar-gutter: stable }` keeps the header from shifting between short and long pages; keep it.
- Bundle: three.js is lazy-loaded only for the interactive medal view; keep it out of the main chunk.
- Style: Tailwind utility classes, lucide-react icons, small focused components. Match the surrounding file's formatting; some older files are dense one-liners — don't reformat them in unrelated changes.

## Making a change

1. Branch from `main` (`feat/…` or `fix/…`).
2. Put logic in `src/lib` with a test in `tests/` (node:test + `node:assert/strict`).
3. Run `npm test && npm run lint && npm run build`.
4. Check the UI in the browser (`npm run dev`), especially the tracker on a narrow (mobile) viewport. `.claude/launch.json` defines the dev server for agent previews.
5. Update `README.md` if user-visible behaviour or stored data changes, and this file if conventions change.
6. Open a PR; describe how you verified changes to stored data.
