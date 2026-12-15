# To-Do List Frontend (React + Vite + Axios)

## Dev Proxy
During development, API calls to `/api/*` are proxied to `http://localhost:5000`.
No CORS setup is required in dev.

## Environment Variables
Optionally override the backend base in production or custom setups by creating `.env` in `frontend/` (see `.env.example`):

```
VITE_API_BASE_URL=https://your-backend-host
```

## Install & Run
```
# From the frontend folder
npm install
npm run dev
```

App will start at `http://localhost:5173`.

## Scripts
- `dev` — start dev server
- `build` — create production build
- `preview` — preview production build
