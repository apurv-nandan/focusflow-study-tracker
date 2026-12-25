# FocusFlow REST API Reference

Base URL (development): `http://localhost:4000` (proxied from client via `/api`).

## Standard Response Envelope

Every endpoint returns:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

On validation or server errors (`400`, `404`, `500`):

```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Descriptive error message",
    "statusCode": 400
  }
}
```

## Endpoints

### Health

- `GET /health` — Returns service uptime, SQLite status, and timestamp.

### Settings

- `GET /settings` — Fetch current persisted user settings.
- `POST /settings` — Validate and persist partial or full user settings.

### Sessions

- `GET /sessions` — List recorded Pomodoro sessions.
- `POST /sessions` — Create a new session (`durationMinutes` 1–600 required).
- `PUT /sessions/:id` — Update a session by ID.
- `DELETE /sessions/:id` — Delete a session by ID.

### Subjects

- `GET /subjects` — List all subjects and nested topics/subtopics.
- `POST /subjects` — Create a new subject (`name` non-empty required).
- `PUT /subjects/:id` — Update a subject by ID.
- `DELETE /subjects/:id` — Delete a subject by ID.

### Tasks

- `GET /tasks` — List daily planner tasks.
- `POST /tasks` — Create a task (`title` non-empty required).
- `PUT /tasks/:id` — Update task status, priority, or title.
- `DELETE /tasks/:id` — Delete a task by ID.

### Notes

- `GET /notes` — List study notes.
- `POST /notes` — Create a note.
- `PUT /notes/:id` — Update note title, Markdown content, or tags.
- `DELETE /notes/:id` — Delete a note by ID.

### Goals

- `GET /goals` — Fetch daily, weekly, and monthly targets.
- `POST /goals` — Update focus goal targets.

### Analytics

- `GET /analytics` — Compute daily focus hours, weekly focus time, monthly trend, most studied subject, syllabus completion percentage, streaks, and 90-day heatmap.
