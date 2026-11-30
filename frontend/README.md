# CivicConnect Frontend

React, Vite and Tailwind CSS frontend for CivicConnect.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_API_URL` to the backend origin (default `http://localhost:5000`).
4. Start the frontend: `npm run dev`.

The frontend always uses the backend API. It does not contain a mock-data mode.

## Main workflows

- Admin authentication through `POST /api/auth/login`.
- Camera management through `/api/cameras`.
- Recorded-video upload and processing history through `/api/videos`.
- Incident review through `/api/incidents`.
- Public incident views exclude rejected incidents at the backend.

Recorded video is used as a demonstration input in place of a live CCTV stream. The application must not represent recorded footage as a live connection.
