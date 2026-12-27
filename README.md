# Global Market Hub

React and Vite marketplace frontend backed directly by Supabase Auth, PostgreSQL, Storage, and row-level security. Buyers browse and send enquiries without an account; sellers and administrators sign in.

## Install and run

```powershell
npm install
Copy-Item frontend\.env.example frontend\.env
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env`. The frontend uses only the public anon key. Never add a Supabase `service_role` or secret key to a `VITE_` variable.

## Supabase database

Apply database migrations in filename order for a new project. Migration `025_supabase_direct_frontend.sql` enables the current direct Supabase client operations with row-level security and permission-checked RPCs. For an existing database, compare its live schema and apply only missing migrations. Do not replay old migrations blindly.

See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for the catalogue schema, public read policies, and the two Vercel environment variables.

## Build and deploy

```powershell
npm run build
```

Deploy the `frontend` directory to Vercel with the Vite preset. Configure the two Supabase variables above in Vercel and redeploy after changing them. The app has no custom Express API dependency.
