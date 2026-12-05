<div align="center">
  <img src="public/icons/icon.svg" alt="PulseTrack icon" width="80" height="80" />
  <h1>PulseTrack</h1>
  <p>A self-hosted workout tracker for building a consistent routine.</p>
  <p>Weekly sessions · Distance goals · Subscription costs · Progress charts</p>
</div>

---

PulseTrack is a responsive React app that keeps your workout history in your browser. Track multiple sports, review your progress, and see what each session costs—without an account or a backend.

## Features

- **Weekly workout tracker** — log sessions by day across multiple sports, with swipe navigation between weeks.
- **Session options** — hold a checked day (or right-click / Shift+F10) to add another session of the same sport that day (the first option; a note confirms the new session and it is outlined), highlight the session, exclude its payment, or exclude that week from the sport's averages. Tapping a session with an entered distance, time or reps asks for confirmation before removing it; distance edits save immediately.
- **Several sessions per day** — log the same sport more than once on a day (for example two swims). The day keeps its usual size and shows `2×` in place of the checkmark, with one distance field per session underneath. Tapping the day opens the options, where each session has its own highlight, payment setting and remove button.
- **Exclude a week from a sport's averages** — leave an unusual week (injury, travel) out of one sport's all-time averages, such as average sessions per week and average distance per session or week; other sports' sessions that week still count. In the all-sports view, the week's other sports still count. The week still appears in totals, bests, charts, records, streaks and medals. Excluded weeks are listed in Settings by sport, where you can include them again. Weeks excluded before this became per sport show as "All sports"; unticking one for a sport keeps it excluded for the other sports logged that week.
- **Medals** — Bronze to Diamond medals for active days, streaks, distance, sports tried and special days, earned automatically from your history. Browse them in 3D, or see every medal you can unlock on the all-medals page. See [Medals](#medals).
- **Collapse, hide or remove tracker rows** — the chevron folds a sport down to one summary line; the eye icon hides it (hidden sports are listed under the tracker, tap one to show it again); × removes the row. None of these delete sessions: history, stats and medals keep them, and adding the sport again shows them.
- **Custom sports** — add sports in Settings to use them in the tracker and subscription selectors.
- **Choose what to log** — in Settings, pick None, Distance (metres), Time (minutes) or Reps as the default for all sports, then set any sport differently (for example Reps for Weight Training). Switching keeps values you already logged.
- **Multi-sport filter** — pick one or more sports on Stats; charts, totals, distance stats and medals combine the chosen sports. The weekly goal shows for one sport or all sports.
- **Best session per sport** — filter Stats to one sport and the Top Exercise card becomes that sport's longest session (or most reps) in the metric it logs.
- **Distance stats** — when any sport logs distance, record metres per session and explore totals, rolling averages and record history. Each sport shows its latest five distance records; "See all" opens the full list.
- **Weekly distance goals** — set goals per sport, with goal history used for past weeks.
- **Subscription cost tracker** — compare cost per session, follow break-even progress, and archive subscription periods while keeping lifetime statistics.
- **Progress dashboard** — explore workout charts, a monthly calendar, and exercise breakdowns with sport and date-range filters.
- **Backup, restore and Excel export** (in Settings) — download or share a JSON backup of your workouts and all settings, restore it on another device or a fresh app install, and export an Excel-readable `.xls` table of your workouts.
- **Mobile-friendly PWA** — home-screen installation where supported, cached offline access, and dark mode that follows your system.

## Quick start

Use **Node.js 22 or 24 LTS** and npm. No environment variables, database, or API keys are required.

```bash
git clone https://github.com/hadabalazs/PulseTrack.git
cd PulseTrack
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Build the production app into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests in `tests/` |
| `npm run lint` | Lint everything in `src/` except the generated `src/components/ui` primitives |
| `npm run lint:fix` | Apply automatic ESLint fixes |

## Project structure

```text
PulseTrack/
├── AGENTS.md               # Architecture, data model and conventions for contributors and AI agents
├── CLAUDE.md               # Points Claude Code at AGENTS.md
├── CONTRIBUTING.md         # How to propose changes
├── .github/
│   ├── workflows/ci.yml    # Lint, test and build on pushes and pull requests
│   └── pull_request_template.md
├── .nvmrc                  # Node.js version for development and CI
├── public/
│   ├── icons/              # App icon
│   ├── medals/             # Pre-rendered medal images
│   ├── manifest.json       # PWA name, appearance, and launch settings
│   ├── _redirects          # SPA fallback for Netlify (also for manual uploads)
│   └── sw.js               # Service worker and offline cache
├── src/
│   ├── components/
│   │   ├── layout/         # Shared navigation and app shell
│   │   ├── medals/         # Medal collection, posters and the lazy-loaded 3D viewer
│   │   ├── settings/       # Settings widgets: custom sports, excluded weeks, Excel export
│   │   ├── stats/          # Charts, goals, calendar and records
│   │   ├── tracker/        # Weekly logging and subscription tracking
│   │   └── ui/             # Reusable interface primitives
│   ├── hooks/              # Shared React hooks
│   ├── lib/                # Calculations, storage, validation and medal rules
│   ├── pages/              # Tracker, stats, settings, all-medals and not-found pages
│   ├── App.jsx             # Routes, system theme handling and the root error screen
│   ├── main.jsx            # App entry point and service worker registration
│   └── index.css           # Theme and global styles
├── tests/                  # Unit tests (node:test) for src/lib
├── scripts/                # Optional Playwright checks and medal image rendering
├── index.html              # HTML entry point
├── package.json            # Dependencies and development commands
├── package-lock.json       # Reproducible npm dependency versions
├── vite.config.js          # Vite and source aliases
├── tailwind.config.js      # Design tokens and Tailwind configuration
├── postcss.config.js       # CSS processing
├── eslint.config.js        # Lint rules
├── jsconfig.json           # Editor support for the @/ import alias
└── netlify.toml            # Netlify build settings
```

## Data and backups

Data is stored in your browser's `localStorage`, separately for each site origin and browser profile. There is no account system or automatic sync between devices.

| Storage key | Contents |
| --- | --- |
| `workout_tracker_logs` | Logged workout sessions |
| `pulsetrack_app_settings` | Preferences, weekly goal history, filters, and weeks excluded from averages |
| `pulsetrack_cost_tracker` | Subscriptions and archived periods |
| `pulsetrack_tracker_sports` | Sports displayed on the tracker, and whether each is collapsed or hidden |
| `pulsetrack_custom_sports` | Custom sports added in Settings |

**JSON backups contain everything:** workout logs, preferences, weekly goal history, excluded weeks, subscriptions, tracker sports and custom sports. Use them to move to a new device or a new home-screen install (each install starts with empty storage).

In Settings, **Replace** restores the backup's workouts and settings. **Merge** keeps what is on the device, adds backup workouts whose IDs aren't already there, and combines custom sports and excluded weeks; other settings stay as they are. Older logs-only backups (a plain list of workouts) still restore; with those, your current settings are kept. Entries with a missing ID, sport or valid `YYYY-MM-DD` date are ignored on restore and on load, so a damaged backup cannot stop the app from opening.

The Excel export (`.xls`: sport, date, day, distance, time and reps) is for viewing in a spreadsheet only; it can't be restored. **Delete All Workouts** (in Settings) asks you to type `delete` before it works, and removes workout logs only; settings, sports and subscriptions stay.

Clearing browser site data removes the stored data. Moving to another domain or browser does not transfer it. Keep backups of workout logs you want to retain.

Workout data stays in the browser. The app loads its fonts from Google Fonts, so it makes external font requests when online.

## Medals

Medals come in five metals, from easiest to rarest: Bronze, Silver, Gold, Platinum and Diamond.

| Medal | Bronze | Silver | Gold | Platinum | Diamond |
| --- | --- | --- | --- | --- | --- |
| Active days in a week | 3 | 5 | 6 | 7 (Perfect Week) | |
| Active days in a month | 12 | 16 | 20 | every day (Perfect Month) | |
| Active days in a year | 25 | 50 | 100 | 200 | 300 |
| Lifetime active days | 1, 10 | 25, 50 | 100, 250 | 500 | 1,000 |
| Sports tried | 3 | 5 | 8 | | |
| Daily streak (days) | 3 | 7 | 14 | 30 | |
| Weekly streak (weeks) | 4 | 8 | 12 | 26 | 52 |
| Monthly streak (months) | 3 | 6 | 12 | 18 | 24 |
| Distance, Running / Walking (km) | 25 | 100 | 500 | 1,000 | 2,000 |
| Distance, Cycling (km) | 100 | 500 | 1,000 | 5,000 | 10,000 |
| Distance, Swimming (km) | 5 | 25 | 100 | 250 | 500 |
| Distance, every other sport (km) | 10 | 50 | 100 | 500 | 1,000 |
| Football sessions played | 10 | 25 | 50 | 100 | |
| Sessions of one sport on one day | | | 2 (Double Session) | 3 (Triple Session) | 5 (Five-Session Day) |

Single medals: Mix It Up (3 sports in a week, Silver), Explore More (4 sports in a month, Silver), All Seasons (a workout every month of a year, Gold), Hat-Trick (football on 3 days in a row, Silver), Hat-Trick Week (3 football sessions in a week, Gold), Multi-Sport Day (2+ different sports on one day, Silver), Fresh Start (January 1), Earth Day (April 22), Back in Motion (after 14+ days off), Your First Year (first-workout anniversary week, Silver).

**See all medals you can unlock**, at the bottom of the medal collection, opens a page (`/medals`) listing every medal with what it takes and whether you have it. In a browser it opens in a new tab; in the installed app it opens inside the app, because an installed app's data isn't shared with the browser on every platform.

How medals are awarded:

- Medals are worked out from your workout history every time, never stored, so restoring a backup restores them, and editing or removing workouts updates them. Old history counts, without a flood of pop-ups.
- Most medals are awarded for each sport separately and for all sports together. Counts are distinct qualifying periods (weeks, months, years, runs).
- Streaks need at least one workout in each day, week or month; each length is awarded once per unbroken run and can be earned again after a gap.
- Highlighting a session or excluding its payment doesn't affect medals; excluded weeks still count.

Where to find them: each sport's row on the tracker shows that week's medals; Stats shows your four latest, following the sport filter; **Browse collection** opens every earned medal in 3D (drag to rotate), and opening one shows all its levels and when you earned it.

Year of Legends (300 active days in a year) has its own design. Medal images are bundled with the app; the 3D viewer (three.js) is downloaded only when you open it, works offline once visited, and falls back to the images if WebGL is unavailable.

## Install and use offline

Open the deployed app over HTTPS and use your browser's install or **Add to Home Screen** option, where available. Visit the pages you need while online first: the service worker caches same-origin resources as they are requested. A page or asset that has not been cached may still require a connection; external fonts are not cached by this service worker.

For a local production preview:

```bash
npm run build
npm run preview
```

If the app ever hits an unexpected error it shows a recovery screen with **Download my data**, which saves everything PulseTrack has stored as a backup you can restore from Settings. Backups made by a newer version of the app are refused until the app is updated.

Service workers can retain earlier files during development. If an old version appears, unregister the service worker in browser developer tools and reload. Avoid clearing local storage unless you intend to remove your workout data.

## Deployment

### Netlify

Import this repository into Netlify. The included `netlify.toml` configures:

- Build command: `npm run build`
- Publish directory: `dist`
- SPA fallback: all application routes serve `index.html`

You can also build locally and upload the `dist/` folder to Netlify.

### Other static hosts

Publish `dist/` over HTTPS and configure a fallback to `index.html` for routes such as `/stats` and `/settings`. The app currently assumes it is served at the domain root. Deployment under a subpath, such as a GitHub Pages project URL, requires changes to Vite's base path, routing, and PWA asset paths.

## Built with

React 18 · Vite 6 · Tailwind CSS 3 · React Router · Recharts · three.js · date-fns · Radix UI · Vaul · Lucide

## Development notes

The app uses JavaScript and JSX (no TypeScript). GitHub Actions runs lint, the unit tests and the build on pushes to `main` and on pull requests.

To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md), keep changes focused, run the tests, lint and build, and describe how you verified changes to workout logging or stored data. Report bugs and suggest improvements through [GitHub Issues](https://github.com/hadabalazs/PulseTrack/issues).

### Medal assets and browser checks

`npm test` includes deterministic award and session-intent tests. Additional browser checks use an existing Playwright installation and Chrome; they never touch your normal browser profile or real workout data. Set `PULSETRACK_PLAYWRIGHT_MODULE` to the installed Playwright module's absolute path if it is outside this project.

- With the development server running on port 5173: `npm run test:browser`.
- With a production preview running on port 5174: `npm run test:offline`.
- With the development server running: `npm run render:medals` regenerates all posters from the same geometry/materials as the interactive renderer.

The scripts accept a preview URL as an additional argument. Browser screenshots default to a temporary `pulsetrack-session-medals` folder; set `PULSETRACK_SCREENSHOTS` to choose a destination. The medal renderer is demand-driven, with drag and keyboard arrow rotation, viewport-sized rendering, resource cleanup on close, and a fresh-context retry after WebGL loss.
