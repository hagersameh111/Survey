# Survey frontend

## Local development

Copy `.env.example` to `.env`, install dependencies with `npm install`, and run `npm run dev` from this directory. Run the backend separately with `npm run dev` from `backend/`. Vite forwards `/api` and `/s/` requests to `VITE_BACKEND_URL` (default `http://127.0.0.1:2000`).

## Production connection

The frontend is a static Vercel app; its SPA rewrite does not proxy API requests. Set `VITE_API_URL` in the frontend build environment to the deployed API base URL ending in `/api/v1` (for example, `https://api.example.com/api/v1`). Set `CORS_ORIGIN` on the backend to the exact deployed frontend origin (for example, `https://survey.example.com`). The backend also needs `MONGO_URI` and `JWT_SECRET` configured in its runtime environment. Rebuild/redeploy the frontend after changing `VITE_API_URL`.
