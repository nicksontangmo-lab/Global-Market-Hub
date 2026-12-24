# Deployment and launch readiness

## Current deployment

- Frontend: `https://global-market-hub-iota.vercel.app` (Vercel project `global-market-hub`, root directory `frontend`)
- API: `https://global-market-hub-api.vercel.app` (Vercel project `global-market-hub-api`, root directory `backend`)
- The frontend production API URL is configured as `https://global-market-hub-api.vercel.app/api`.
- The API's allowed frontend origin is configured as `https://global-market-hub-iota.vercel.app`.
- Both projects were redeployed after these values were corrected. Confirm current deployments in Vercel before a future release.

## Supabase setup

The production database was audited: 14 application tables were present, row level security was enabled on all audited tables, database functions were present, and the `product-images` bucket existed. Migration 021's public catalogue eligibility policy was applied and verified. The Supabase migration ledger table was not present during the audit, so the database cannot establish a trustworthy applied-through migration number. Do not blindly replay all migrations against production. Compare the live schema with `database/migrations/001` through `021`, then apply only missing, safe migrations and establish migration tracking through the project's normal controlled process.

The current live integration probe resolves both frontend and API to Supabase project `emignwrcksstszdxezyb`. On 2026-12-24, the production API health request returned HTTP 503. Its Vercel runtime log showed a read-only query denied with PostgreSQL code `42501` (`permission denied for table profiles`), which means the configured server credential is not reaching the API as an elevated Supabase role. The backend health probe now sends modern `sb_secret_...` keys only in the `apikey` header, as required by Supabase; legacy JWT `service_role` keys retain the bearer header. The production health check still needs to return `database: ok` before seller and admin workflows are usable.

In the Supabase Dashboard, open **Settings → API Keys** and copy the project's secret key (`sb_secret_...`) or legacy `service_role` key. Set it as the Vercel API project's production `SUPABASE_SECRET_KEY`, confirm `SUPABASE_URL` points to the same project, redeploy the API, and verify `https://global-market-hub-api.vercel.app/api/health`. Keep this credential server-side and never grant public `anon` access to the `profiles` table to work around the error. The Vercel CLI does not allow production secret values to be pulled locally.

Migrations 002 and 004 create the `product-images` bucket and restrict uploads to authenticated active sellers. Verify these policies after any database change.

The current workspace adds migrations 022 and 023. Neither should be assumed applied to production: the migration ledger was absent during the prior audit, and the live dashboard could not be reached from this workspace. Migration 023 provides permission-checked category RPCs so category management can continue when the API is unavailable; compare the live schema and apply it through the Supabase SQL Editor before expecting those controls to save. Local `backend/.env` is also absent, so `npm run dev:api` exits until a server-side key is configured locally.

## Required before full commercial launch

- In Supabase Auth, set the production Site URL to the frontend origin and allow the exact `${origin}/reset-password` callback. Configure a production email sender/provider and test delivery, recovery-link navigation, password update, and subsequent sign-in with an account you control. Also test signup and profile creation with separate buyer and seller accounts.
- Confirm the initial administrator and role provisioning through an authorized operator; never promote an account from client-controlled signup data.
- Publish the operator's legal business name, contact channel, applicable terms, privacy details, and any local disclosures. The current privacy notice says the operator should provide current contact details.
- Decide whether checkout remains a manual seller-confirmed request or needs a supported online payment provider. The current site does not charge buyers, reserve stock, or produce a paid order.
- If automated email or overdue reminders are required, configure a mail provider and a scheduled job with a protected credential; the current notifications are in-app only and there is no scheduled reminder service.
- Verify backup/restore arrangements in the Supabase account and perform a restore drill before storing business-critical data.

Never put the Supabase secret key in a `VITE_` variable. Keep `SUPABASE_SECRET_KEY` server-side and configure CORS with the exact frontend HTTPS origin.
