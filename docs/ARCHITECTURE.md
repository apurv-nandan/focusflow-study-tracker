# FocusFlow Architecture

## Overview

FocusFlow uses an **offline-first client repository architecture** paired with a **modular Express + TypeScript REST API**.

```text
Frontend Pages & Contexts
         │
         ▼
  studyRepository (client/src/services/studyRepository.ts)
   ├──► Express API Service (client/src/services/api.ts) [Primary Sync when Online]
   └──► IndexedDB Service (client/src/services/db.ts)     [Offline Store & Fallback]
```

## Storage Layers

1. **`localStorage`** (`client/src/utils/storage.ts`)
   - `focusflow_settings_v1`: Theme, accent color, durations, notifications, auto-start, ambient sound selection & volume — sanitized with strict schema bounds on read/write.
   - `focusflow_timer_state_v1`: Active Pomodoro timer snapshot (`mode`, `status`, `targetEndTimeMs`, `secondsLeft`, `completedPomodorosInCycle`, selected subject/topic/notes) enabling seamless recovery across refreshes and background tab throttling.
2. **IndexedDB (`focusflow_db`, v2)**
   - Object stores: `sessions` (with `by_date` index), `subjects`, `tasks` (with `by_date` index), `notes`, and `goals`.
   - Handles `onblocked`, `onversionchange`, `onclose`, and transaction abort/error rejection cleanly.
3. **Express REST API (`/server`)**
   - Strict input validation & sanitization in controllers, malformed JSON `400` handling, Helmet security headers, and explicit CORS allowlist.
   - Backed by `StorageAdapter` (`server/src/services/storageService.ts`), allowing drop-in replacement with SQLite/PostgreSQL/MongoDB.
