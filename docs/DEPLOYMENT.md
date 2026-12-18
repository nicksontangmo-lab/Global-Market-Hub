# Deployment

Deploy two Vercel projects from this repository. First apply Supabase migrations `001` through `019` in order. For the frontend, set Root Directory to `frontend`, choose the Vite preset, and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_URL` to the API project's HTTPS URL ending in `/api`.
For the Express API, set Root Directory to `backend` and choose the Express preset. Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `FRONTEND_ORIGIN` in that project's server-side environment. Set `FRONTEND_ORIGIN` to the frontend project's exact HTTPS origin. Never use the Supabase secret key in a `VITE_` variable.
Configure Supabase Auth site and redirect URLs and an email provider. Verify signup/profile creation and that the public product query only returns rows permitted by RLS.
Configure CORS with the exact frontend origin. Migrations 002 and 004 create the `product-images` Storage bucket and restrict uploads to authenticated active sellers.
