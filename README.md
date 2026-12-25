<div align="center">
  <img src="./public/focusflow-banner.svg" alt="FocusFlow Banner" width="100%" />
</div>

# FocusFlow — Minimalist Focus & Study Tracker

**FocusFlow** is an Apple-inspired, distraction-free focus and study companion built with **React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts**, and an **Express.js + TypeScript** backend.

It works **100% offline with zero authentication** using **IndexedDB** for permanent study data and **`localStorage`** for user preferences, while maintaining a clean REST API layer ready for future multi-device sync.

---

## Features

- **Calming Dashboard**: Today's Pomodoro sessions, focus time, current streak, tasks completed, Quick Start button, recent activity, and animated weekly progress chart.
- **Pomodoro Focus Timer**: Pomodoro (25m), Short Break (5m), and Long Break (15m) with customizable durations, Start/Pause/Resume/Reset/Skip, optional auto-switch, Web Audio completion chime, Desktop Notifications, motivational quotes, **Fullscreen Focus Mode**, and a persistent **Floating Timer Widget**.
- **Topic / Syllabus Tracker**: Hierarchical `Subject → Topic → Subtopic` organization with checkboxes, progress bars, completion percentages, expand/collapse, instant search, and drag-and-drop reordering.
- **Daily Study Planner**: Plan daily tasks with estimated duration, priority (`High`, `Medium`, `Low`), status (`Pending`, `Completed`, `Missed`), and live daily completion progress.
- **Permanent Session History**: Logs every completed Pomodoro with date, start/end time, duration, subject, topic, and editable notes in IndexedDB.
- **Analytics Dashboard (Recharts)**: Daily focus hours, weekly focus time, 6-month trend, most studied subject, syllabus completion %, Pomodoro subject distribution, current & longest streaks, and a 91-day consistency heatmap.
- **Offline Ambient Soundscapes**: Built-in Web Audio synthesized soundscapes (**Rain, Forest, Cafe, White Noise, Ocean, Fireplace, Keyboard Sounds**) with volume slider, loop toggle, and remembered selection.
- **Markdown Study Notes**: Split/Edit/Preview Markdown editor with autosave, tag filtering, and full-text search.
- **Goals & Celebrations**: Daily, weekly, and monthly targets with animated SVG progress rings and confetti celebrations when your daily goal is completed.
- **Settings & Backup**: Light / Dark / System theme modes, custom accent color picker, timer & notification toggles, JSON export/import, and reset.
- **Power-User Extras & PWA**: Keyboard shortcuts (`Ctrl+Space` timer toggle, `Ctrl+N` new task, `Ctrl+K` global search), lazy-loaded routes, Error Boundaries, WCAG accessibility, and offline PWA support.

---

## Screenshots

| Dashboard                                                  | Pomodoro Focus Mode                                |
| ---------------------------------------------------------- | -------------------------------------------------- |
| ![Dashboard Placeholder](./docs/screenshots/dashboard.png) | ![Timer Placeholder](./docs/screenshots/timer.png) |

| Syllabus Tracker                                         | Analytics & Heatmap                                        |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| ![Syllabus Placeholder](./docs/screenshots/syllabus.png) | ![Analytics Placeholder](./docs/screenshots/analytics.png) |

_(Add your captured screenshots to `docs/screenshots/` before publishing.)_

---

## Installation

### Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`

### Setup

```bash
git clone https://github.com/apurv-nandan/focusflow-study-tracker.git
cd focusflow-study-tracker
npm install
```

---

## Running the Application

### Run Both Frontend & Backend Concurrently

```bash
npm run dev
```

- **Frontend (Vite):** `http://localhost:5173`
- **Backend (Express API):** `http://localhost:4000`

### Run Frontend Only

```bash
npm run dev:client
```

### Run Backend Only

```bash
npm run dev:server
```

### Lint, Typecheck, and Production Build

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Folder Structure

```text
focusflow-study-tracker/
├── client/
│   ├── public/               # PWA manifest, service worker, icons
│   └── src/
│       ├── assets/           # Brand vector assets
│       ├── components/       # Layout, FloatingTimerWidget, SearchModal, ProgressRing, ErrorBoundary
│       ├── context/          # SettingsContext, StudyDataContext, TimerContext, AmbientSoundContext
│       ├── hooks/            # useKeyboardShortcuts
│       ├── pages/            # Lazy-loaded route pages (Dashboard, Timer, Syllabus, Planner, etc.)
│       ├── services/         # IndexedDB service, offline Web Audio engine, sync API client
│       ├── types/            # Strict TypeScript interfaces
│       └── utils/            # Constants, streak/progress helpers, Markdown renderer
├── server/
│   └── src/
│       ├── controllers/      # Route handlers
│       ├── middleware/       # Validation & centralized error handling
│       ├── routes/           # Express REST router
│       ├── services/         # StorageAdapter & analytics aggregator
│       └── types/            # Backend TypeScript contracts
├── docs/                     # Architecture & API documentation
├── public/                   # Repository showcase assets
├── LICENSE
└── README.md
```

---

## Future Improvements

- Optional SQLite / PostgreSQL adapter drop-in for `StorageAdapter` in `/server`
- Multi-device end-to-end encrypted sync
- Calendar `.ics` export for planned study blocks
- Spaced-repetition topic reminders inside the Syllabus Tracker

---

## License

Licensed under the [MIT License](./LICENSE).
