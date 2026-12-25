<div align="center">
  <img src="./public/focusflow-banner.svg" alt="FocusFlow Banner" width="100%" />
</div>

# FocusFlow — Minimalist Focus & Study Tracker

**FocusFlow** is an Apple-inspired, distraction-free focus and study companion built with **React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts**, and an **Express.js + TypeScript** backend.

It works **100% offline with zero authentication** using **IndexedDB** (`focusflow_db`) for permanent study data and **`localStorage`** for preferences & timer state, while maintaining a clean REST API layer (`Frontend → Repository → Express API → StorageAdapter`) ready for future multi-device sync.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                   React 19 Client (/client)                 │
│  Pages (Lazy) ─► Contexts (Timer / Settings / StudyData)    │
│                        │                                    │
│                        ▼                                    │
│              studyRepository (Service Layer)                │
│               ├──► Express API (/api/*) [Primary Sync]      │
│               └──► IndexedDB (dbService) [Offline Fallback] │
│              localStorage [Preferences & Timer Recovery]    │
└─────────────────────────────────────────────────────────────┘
                         │  HTTP / JSON (Vite Proxy -> :4000)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│               Express + TypeScript API (/server)            │
│  Routes ─► Validation & Error Middleware ─► Controllers     │
│                                                  │          │
│                                                  ▼          │
│                               StorageAdapter + Analytics    │
└─────────────────────────────────────────────────────────────┘
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for full details.

---

## Features

- **Calming Dashboard**: Today's Pomodoro sessions, focus time, current streak, tasks completed, Quick Start button, recent activity, and animated weekly progress chart.
- **Drift-Free Pomodoro Timer**: Pomodoro (25m), Short Break (5m), and Long Break (15m) with wall-clock `targetEndTimeMs` tracking (accurate across background tabs), automatic refresh persistence, customizable durations, Start/Pause/Resume/Reset/Skip, optional auto-switch, Web Audio completion chime, Desktop Notifications, motivational quotes, **Fullscreen Focus Mode**, and a persistent **Floating Timer Widget**.
- **Topic / Syllabus Tracker**: Hierarchical `Subject → Topic → Subtopic` organization with checkboxes, progress bars, completion percentages, expand/collapse, instant search, and drag-and-drop reordering.
- **Daily Study Planner**: Plan daily tasks with estimated duration, priority (`High`, `Medium`, `Low`), status (`Pending`, `Completed`, `Missed`), and live daily completion progress.
- **Permanent Session History**: Logs every completed Pomodoro with date, start/end time, duration, subject, topic, and editable notes in IndexedDB.
- **Analytics Dashboard (Recharts)**: Daily focus hours, weekly focus time, 6-month trend, most studied subject, syllabus completion %, Pomodoro subject distribution, current & longest streaks, and a 91-day consistency heatmap.
- **Offline Ambient Soundscapes**: Built-in Web Audio synthesized soundscapes (**Rain, Forest, Cafe, White Noise, Ocean, Fireplace, Keyboard Sounds**) with volume slider, loop toggle, and remembered selection.
- **Markdown Study Notes**: Split/Edit/Preview XSS-safe Markdown editor with debounced autosave (flushed on note switch), tag filtering, and full-text search.
- **Goals & Celebrations**: Daily, weekly, and monthly targets with animated SVG progress rings and confetti celebrations when your daily goal is completed.
- **Settings & Backup**: Light / Dark / System theme modes, custom accent color picker, timer & notification toggles, schema-validated JSON export/import, and reset.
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

### Typecheck, Lint, and Production Build

```bash
npm run typecheck
npm run lint
npm run build
```

---

## API Documentation

Full endpoint reference is documented in [docs/API.md](./docs/API.md):

- `GET /health` — Service health & uptime
- `GET /settings`, `POST /settings` — Read & persist validated settings
- `GET /sessions`, `POST /sessions`, `PUT /sessions/:id`, `DELETE /sessions/:id` — Manage Pomodoro sessions
- `GET /subjects`, `POST /subjects`, `PUT /subjects/:id`, `DELETE /subjects/:id` — Manage syllabus subjects & topics
- `GET /analytics` — Aggregated focus streaks, trends, and heatmap summary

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
│       ├── services/         # IndexedDB service, studyRepository, Express API client, Web Audio engine
│       ├── types/            # Strict TypeScript interfaces
│       └── utils/            # Constants, safe storage sanitizers, Markdown renderer
├── server/
│   └── src/
│       ├── controllers/      # Validated route handlers
│       ├── middleware/       # Error handling & JSON validation middleware
│       ├── routes/           # Express REST router
│       ├── services/         # StorageAdapter & analytics aggregator
│       └── types/            # Backend TypeScript contracts
├── docs/                     # Architecture & API documentation
├── public/                   # Repository showcase assets
├── LICENSE
└── README.md
```

---

## Known Issues & Notes

- **In-Memory Server Adapter**: The Express backend currently uses `InMemoryStorageService` (implementing `StorageAdapter`) for zero-database local execution; server-side state resets when the Node process restarts while client study data remains safely persisted in IndexedDB.
- **Browser Audio & Notification Permissions**: Ambient sound playback and desktop completion notifications require an initial user interaction (browser autoplay/notification policy).
- **Private Browsing Storage Limits**: Some browsers restrict IndexedDB persistence in incognito/private sessions; use Settings → Export Data (JSON) for portable backups.

---

## License

Licensed under the [MIT License](./LICENSE).
