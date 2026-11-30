# CivicConnect frontend ↔ backend API contract

The frontend currently runs on an in-browser mock layer (`src/services/mock/`).
This document lists exactly what each screen expects from the Node/Express
backend, so the backend can be built against it and the mocks switched off.

## Switching from mocks to the backend

1. Implement the endpoints below.
2. In `frontend/.env.local` set:
   ```
   VITE_API_URL=http://localhost:5000
   VITE_USE_MOCKS=false
   ```
3. Nothing else changes. Pages call the feature services
   (`src/features/*/*.service.js`); each service already has the real Axios call
   next to its mock branch.

## Conventions

- Base URL: `VITE_API_URL`; every path below already includes `/api`.
- Auth: `Authorization: Bearer <JWT>` on every request once logged in
  (added by the Axios interceptor in `src/services/api.js`).
- The JWT must carry an `exp` claim. The frontend logs the admin out when it
  passes, and on any `401` from a non-login endpoint.
- Errors: `{ "message": "Human readable reason" }` with a proper status code.
  `message` is shown to the user verbatim. Optional `errors` for field errors.
- Timestamps: ISO 8601 strings. Confidence: number `0..1`.
- Enums are UPPER_CASE strings (see below).

## Enums

| Name             | Values                                                                       |
| ---------------- | ---------------------------------------------------------------------------- |
| Issue type       | `POTHOLE`, `GARBAGE`                                                         |
| Incident status  | `PENDING`, `VERIFIED`, `RESOLVED`, `REJECTED`                                |
| Camera status    | `ONLINE`, `OFFLINE`                                                          |
| Camera source    | `SIMULATED` (recorded video), `CCTV` (live camera)                           |
| Video job status | `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`                                |
| User role        | `ADMIN`, `OPERATOR` (both can review incidents); any other role is read-only |

## Endpoints

### Auth

**`POST /api/auth/login`** (public)

```json
// request
{ "email": "admin@city.gov.in", "password": "••••••" }
// 200
{ "token": "<JWT>", "user": { "id": "…", "name": "Priya R", "email": "…", "role": "ADMIN" } }
// 401
{ "message": "Invalid email or password." }
```

There is no registration endpoint, by design.

### Incidents

**`GET /api/incidents`**: used by both the public portal and the admin

```json
{ "incidents": [Incident, …] }
```

**`GET /api/incidents/:id`** → `{ "incident": Incident }` · `404` if unknown

**`PATCH /api/incidents/:id/status`** (auth: ADMIN/OPERATOR)

```json
// request (note is optional, but the UI requires one for REJECTED)
{ "status": "VERIFIED", "note": "Confirmed from evidence frame" }
// 200
{ "incident": Incident }   // with the new history entry appended
```

Transitions offered by the UI: `PENDING → VERIFIED | REJECTED`,
`VERIFIED → RESOLVED | REJECTED`. The backend should enforce these.

```jsonc
// Incident
{
  "id": "INC-1042",
  "type": "POTHOLE",
  "status": "PENDING",
  "confidence": 0.87,
  "location": {
    "address": "80 Feet Rd, Koramangala",
    "area": "Koramangala",
    "lat": 12.9352,
    "lng": 77.6245,
  },
  "camera": {
    "id": "CAM-BLR-002",
    "name": "Koramangala camera",
    "source": "SIMULATED",
  },
  "detectedAt": "2026-11-27T09:20:00.000Z",
  "updatedAt": "2026-11-27T10:02:00.000Z",
  "imageUrl": "https://…/evidence/INC-1042.jpg", // null if no frame was saved
  "history": [
    {
      "status": "PENDING",
      "at": "…",
      "by": "CivicConnect AI",
      "note": "Detected in camera footage",
    },
    { "status": "VERIFIED", "at": "…", "by": "Priya R", "note": "…" },
  ],
}
```

### Cameras (auth: ADMIN)

| Method | Path               | Body                            | Response                                       |
| ------ | ------------------ | ------------------------------- | ---------------------------------------------- |
| GET    | `/api/cameras`     |                                 | `{ "cameras": [Camera] }`                      |
| POST   | `/api/cameras`     | `CameraInput` (+ optional `id`) | `{ "camera": Camera }` · `409` on duplicate ID |
| PATCH  | `/api/cameras/:id` | partial `CameraInput`           | `{ "camera": Camera }`                         |
| DELETE | `/api/cameras/:id` |                                 | `204` or `{ "success": true }`                 |

```jsonc
// CameraInput
{
  "name": "…",
  "location": { "address": "…", "area": "…", "lat": 12.97, "lng": 77.6 },
  "source": "SIMULATED",
  "status": "ONLINE",
}
// Camera = CameraInput + { "id": "CAM-BLR-001", "lastSeenAt": "…" | null, "createdAt": "…" }
```

Deleting a camera must not delete incidents it already detected (the UI says so).

### Videos (auth: ADMIN/OPERATOR)

**`POST /api/videos/upload`**: `multipart/form-data` with fields `video`
(MP4/AVI/MOV, ≤ 500 MB) and `cameraId`. The UI shows upload progress from the
request itself.

```json
{ "video": VideoJob }   // status QUEUED
```

**`GET /api/videos/:id/status`**: polled every 2 s until `COMPLETED` or `FAILED`

```jsonc
// VideoJob
{
  "id": "VID-…",
  "fileName": "koramangala-0900.mp4",
  "fileSize": 104857600,
  "camera": { "id": "CAM-BLR-002", "name": "Koramangala camera" },
  "status": "PROCESSING",
  "progress": 42, // 0..100
  "createdAt": "…",
  "completedAt": "…", // when COMPLETED
  "error": "Could not decode frames…", // when FAILED
  "summary": {
    "potholes": 3,
    "garbage": 1,
    "framesAnalyzed": 900,
    "durationSeconds": 180,
  }, // when COMPLETED
  "detections": [
    { "id": "…", "type": "POTHOLE", "confidence": 0.91, "frameTime": "01:42" },
  ], // when COMPLETED
}
```

The UI only shows results when the backend reports `COMPLETED`; it never infers them.

## Gaps: needed or recommended, not in the proposed contract

| Need                                                                                                                           | Why                                                                                  | Current workaround                                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Public incident listing that excludes `REJECTED` (e.g. `GET /api/incidents?public=true`, or a role-aware `GET /api/incidents`) | The public portal shouldn't receive rejected false positives at all                  | `getPublicIncidents()` filters client-side in `incident.service.js`   |
| Server-side filtering/pagination on `GET /api/incidents` (`type`, `status`, `from`, `q`, `page`)                               | Lists are filtered in the browser, which won't scale beyond a few thousand incidents | Full list is fetched and filtered client-side                         |
| `GET /api/stats` (counts by status/type, daily trend)                                                                          | Home and Overview compute stats from the full incident list                          | Derived client-side from `GET /api/incidents`                         |
| `GET /api/videos` (recent jobs)                                                                                                | Upload history only covers the current page visit                                    | Jobs are kept in page state                                           |
| Admin activity log (e.g. `GET /api/activity`)                                                                                  | "Recent review activity" is built from incident `history` entries                    | Derived from `history`; fine if every status change is recorded there |
| `GET /api/auth/me`                                                                                                             | To refresh role/name without re-login                                                | User is stored with the token at login                                |

## Mock-mode notes

- Demo login: `admin@civicconnect.dev` / `admin123`.
- Sample data is generated once and saved in `localStorage` (`civicsense:mock:v1`);
  clear it to reset. Every sample record has `isSample: true`, and the UI shows
  a "Demo mode" banner on every page.
- Video processing is simulated: upload progress is faked, the job is queued for
  about 2.5 s, then "processes" for 8–18 s. The results are clearly labelled as sample results.
  Upload a file whose name contains `corrupt` to see the failure path.
