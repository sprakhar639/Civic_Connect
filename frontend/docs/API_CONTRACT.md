# CivicConnect API contract

The frontend uses the real Express backend. No browser-side mock API or generated incident data is used.

## Configuration

Set `VITE_API_URL` to the backend origin, for example `http://localhost:5000`. API paths below include the `/api` prefix.

## Authentication

- `POST /api/auth/login` — `{ email, password }` -> `{ token, user }`
- `GET /api/auth/me` — authenticated current user.

## Cameras

- `GET /api/cameras` -> `{ cameras }`
- `POST /api/cameras` -> `{ camera }`
- `PATCH /api/cameras/:id` -> `{ camera }`
- `DELETE /api/cameras/:id` -> `204`

## Videos

- `GET /api/videos` -> `{ videos }` (authenticated)
- `POST /api/videos/upload` — multipart fields `video` and `cameraId` -> `{ video }`
- `GET /api/videos/:id/status` -> `{ video }`

Video statuses: `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`.

The AI worker uses authenticated internal endpoints:

- `GET /api/internal/video-jobs/next`
- `GET /api/internal/video-jobs/:id/file`
- `PATCH /api/internal/video-jobs/:id/progress`
- `POST /api/internal/video-jobs/:id/result`
- `POST /api/internal/video-jobs/:id/fail`

## Incidents

- `GET /api/incidents` — authenticated staff see all incidents; public callers see non-rejected incidents.
- `GET /api/incidents/:id` — same visibility rules.
- `PATCH /api/incidents/:id/status` — authenticated ADMIN/OPERATOR.

Incident statuses: `PENDING`, `VERIFIED`, `RESOLVED`, `REJECTED`.

## Data integrity

Dashboard values are derived from API responses. Empty database responses must render zero counts and empty states; the frontend must not invent cameras, incidents, confidence values, or video results.
