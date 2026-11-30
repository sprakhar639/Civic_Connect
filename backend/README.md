# CivicConnect Backend

Express/MongoDB API aligned to `frontend/docs/API_CONTRACT.md`.

## Setup

1. Install Node.js 20 LTS or newer.
2. Copy `.env.example` to `.env`.
3. Set MongoDB URI, a random 64+ character JWT secret, frontend origin, and a separate random internal API key.
4. `npm install`
5. Create the first administrator by setting `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `.env`, then run `npm run seed:admin`.
6. Remove the seed variables from `.env` after the one-time seed.
7. Run `npm run dev`.

Generate secrets with:
`node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

## Frontend

Set in `frontend/.env.local`:
`VITE_API_URL=http://localhost:5000`
The frontend uses the backend API directly; no mock-mode flag is required.

The frontend expects the exact response envelopes documented in its API contract.

## Security included

- JWT signature, issuer, audience, expiry and algorithm validation.
- User lookup on each authenticated request, including account deactivation checks.
- Role-based authorization.
- Login rate limiting.
- bcrypt password hashing.
- Zod request validation.
- Helmet security headers and strict CORS allow-list.
- Multer extension and size restrictions.
- Separate constant-time-checked internal service API key.
- Generic 500 responses in production.
- No public registration endpoint.

## Video processing architecture

The backend stores uploaded videos as queued `VideoJob` records. The Python worker authenticates with `INTERNAL_API_KEY`, claims a queued job, downloads its video, processes it, posts detections and evidence, and reports completion/failure.

The worker and backend must share network access, not necessarily a filesystem volume, because the worker downloads the video through the authenticated internal endpoint.

## Important deployment notes

- Put `uploads/` on persistent storage. Ephemeral filesystems will lose videos/evidence on redeploy.
- Use HTTPS in production.
- Set `FRONTEND_ORIGIN` to the exact deployed frontend origin(s).
- Keep `.env`, uploads and model weights out of Git.
- Add a durable queue (Redis/BullMQ) and object storage before production-scale use.
- The current polling worker is an MVP queue, not a distributed high-throughput job system.
