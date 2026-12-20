# Deployment and launch readiness

## Current deployment

- Frontend: `https://global-market-hub-iota.vercel.app` (Vercel project `global-market-hub`, root directory `frontend`)
- API: `https://global-market-hub-api.vercel.app` (Vercel project `global-market-hub-api`, root directory `backend`)
- The frontend production API URL is configured as `https://global-market-hub-api.vercel.app/api`.
- The API's allowed frontend origin is configured as `https://global-market-hub-iota.vercel.app`.
- Both projects were redeployed after these values were corrected. Confirm current deployments in Vercel before a future release.

## Supabase setup

The production database was audited: 14 application tables were present, row level security was enabled on all audited tables, database functions were present, and the `product-images` bucket existed. Migration 021's public catalogue eligibility policy was applied and verified. The Supabase migration ledger table was not present during the audit, so the database cannot establish a trustworthy applied-through migration number. Do not blindly replay all migrations against production. Compare the live schema with `database/migrations/001` through `021`, then apply only missing, safe migrations and establish migration tracking through the project's normal controlled process.

The current live integration probe resolves both frontend and API to Supabase project `emignwrcksstszdxezyb`, but the API's service-key database query fails. A read-only request with the frontend publishable key reaches Supabase and is denied table access as expected for an unauthenticated public role. Recheck the Vercel API project's production `SUPABASE_SECRET_KEY` value and type against this same Supabase project; the admin API remains unavailable until the server credential can read the `profiles` table. Do not replace it with the frontend publishable key.

Migrations 002 and 004 create the `product-images` bucket and restrict uploads to authenticated active sellers. Verify these policies after any database change.

## Required before full commercial launch

- In Supabase Auth, set the production Site URL to the frontend origin and allow the exact `${origin}/reset-password` callback. Configure a production email sender/provider and test delivery, recovery-link navigation, password update, and subsequent sign-in with an account you control. Also test signup and profile creation with separate buyer and seller accounts.
- Confirm the initial administrator and role provisioning through an authorized operator; never promote an account from client-controlled signup data.
- Publish the operator's legal business name, contact channel, applicable terms, privacy details, and any local disclosures. The current privacy notice says the operator should provide current contact details.
- Decide whether checkout remains a manual seller-confirmed request or needs a supported online payment provider. The current site does not charge buyers, reserve stock, or produce a paid order.
- If automated email or overdue reminders are required, configure a mail provider and a scheduled job with a protected credential; the current notifications are in-app only and there is no scheduled reminder service.
- Verify backup/restore arrangements in the Supabase account and perform a restore drill before storing business-critical data.

Never put the Supabase secret key in a `VITE_` variable. Keep `SUPABASE_SECRET_KEY` server-side and configure CORS with the exact frontend HTTPS origin.
