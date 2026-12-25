# FocusFlow Architecture

## Overview

FocusFlow is designed with an **offline-first client architecture** paired with a **modular Express + TypeScript REST API** so that future cloud sync can be enabled without refactoring frontend components.

## Storage Layers

1. **`localStorage` (`focusflow_settings_v1`)**
   - Persists UI and timer preferences (`theme`, `accentColor`, Pomodoro/break durations, auto-start toggles, notification flags, ambient sound selection & volume).
   - Managed by `SettingsContext`.
2. **IndexedDB (`focusflow_db`)**
   - Persists study entities across five object stores:
     - `sessions` (completed Pomodoro/break logs)
     - `subjects` (nested Subject -> Topic -> Subtopic tree)
     - `tasks` (Daily Study Planner tasks)
     - `notes` (Markdown notes + tags)
     - `goals` (Daily/weekly/monthly focus targets)
   - Managed by `dbService` (`client/src/services/db.ts`) and `StudyDataContext`.
3. **Express REST API (`/server`)**
   - Exposes `/health`, `/settings`, `/sessions`, `/subjects`, and `/analytics`.
   - Uses a `StorageAdapter` repository interface (`server/src/services/storageService.ts`), currently implemented in-memory (`InMemoryStorageService`) so replacing it with SQLite/PostgreSQL/MongoDB requires changing only the adapter.
