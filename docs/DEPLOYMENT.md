# Deployment and launch readiness

## Frontend

Deploy the `frontend` directory to Vercel with the Vite preset. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for each Vercel environment and redeploy after saving them. The frontend now reads and writes through Supabase directly; it does not require an Express API deployment or API CORS configuration.

The repository previously documented `https://global-market-hub-iota.vercel.app` as the frontend deployment. Confirm the current Vercel project and domains before release.

## Database rollout

The existing Supabase project was previously audited with the core marketplace tables, row-level security, database functions, and the `product-images` bucket present. Migrations 022 and 023 were applied in production on 2026-12-26. Its migration ledger was absent at that time, so the applied-through version could not be trusted. Compare the live schema before applying migrations. Do not blindly replay migrations 001 through 024.

Apply `database/migrations/025_supabase_direct_frontend.sql` after confirming that its prerequisite tables and functions exist. It opens only the grants required for direct frontend operations and adds permission-checked functions for actions that need atomic database enforcement. The browser continues to use the public anon key; all write access remains limited by RLS or those authenticated functions.

The recorded production Supabase project reference was `emignwrcksstszdxezyb`. Confirm this still matches the Vercel frontend `VITE_SUPABASE_URL` before deploying. Do not put a service role or secret key in the frontend.

## Safe production updates

- Build and inspect a Vercel preview before promoting frontend changes.
- Apply compatible database changes before deploying code that depends on them.
- Use additive database changes first. Delay renames and drops until deployed code no longer uses the old schema and a verified backup exists.
- Keep a tested backup and a restore procedure for production data.

## Authentication and launch checks

Supabase Auth should use the production frontend origin as its Site URL and allow the production callbacks `/account`, `/seller/login`, and `/reset-password`, plus the local development callback if needed. Verify signup, email confirmation, recovery-link navigation, password update, and sign-in with accounts you control. Configure a production email sender before relying on account email flows.

Before commercial launch, confirm the initial administrator through a trusted Supabase SQL Editor session, publish the operator's legal and contact details, decide whether checkout remains a seller-confirmed request or needs an online payment provider, and configure a backup plan. The current marketplace does not charge buyers or reserve stock.
