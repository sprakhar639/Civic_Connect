# Backend structure

The backend is organized by feature. Each feature owns its routes, controller, service, and domain model.

```text
src/
  config/                 # Database and infrastructure configuration
  features/
    auth/                 # Authentication routes, controller, service, User model
    cameras/              # Camera routes, controller, Camera model
    incidents/            # Incident routes, controller, service, Incident model
    videos/               # Video routes, controller, service, VideoJob model,
                           # plus internal worker routes/controller
  middleware/             # Shared authentication, validation, error middleware
  shared/
    validators/           # Shared Zod request schemas
  utils/                  # Shared errors, JWT and async handler utilities
```

`app.js` composes feature routers. API paths and response contracts are unchanged.

## Environment

The archive intentionally excludes `.env` and uploaded runtime files. Keep your existing local `backend/.env`; do not replace it with `.env.example` unless you fill in your own secrets and database URI.
