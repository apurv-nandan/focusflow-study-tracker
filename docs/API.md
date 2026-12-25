# FocusFlow REST API Reference

Base URL (development): `http://localhost:4000` (proxied from client via `/api`).

## Endpoints

### Health

- `GET /health` — Returns service uptime and timestamp.

### Settings

- `GET /settings` — Fetch current persisted user settings.
- `POST /settings` — Save partial or full user settings.

### Sessions

- `GET /sessions` — List recorded Pomodoro sessions.
- `POST /sessions` — Create a new session (`durationMinutes` required).
- `PUT /sessions/:id` — Update a session by ID.
- `DELETE /sessions/:id` — Delete a session by ID.

### Subjects

- `GET /subjects` — List all subjects and nested topics/subtopics.
- `POST /subjects` — Create a new subject (`name` required).
- `PUT /subjects/:id` — Update a subject by ID.
- `DELETE /subjects/:id` — Delete a subject by ID.

### Analytics

- `GET /analytics` — Compute daily focus hours, weekly focus time, monthly trend, most studied subject, syllabus completion percentage, streaks, and 90-day heatmap.
