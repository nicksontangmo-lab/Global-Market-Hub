# Deployment

Deploy two Vercel projects from this repository. For the frontend, set Root Directory to `frontend`, choose the Vite preset, and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_URL` to the API project's HTTPS URL ending in `/api`.
For the Express API, set Root Directory to `backend` and choose the Express preset. Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `FRONTEND_ORIGIN` in that project's server-side environment. Set `FRONTEND_ORIGIN` to the frontend project's exact HTTPS origin. Never use the Supabase secret key in a `VITE_` variable.
Apply database migrations `001` through `012` in order to the Supabase project. Configure Auth site and redirect URLs and an email provider. Verify signup/profile creation and that the public product query only returns rows permitted by RLS.
Configure CORS with exact frontend origins. Migration 002 creates the `product-images` Storage bucket and its policies; review those policies before production.
