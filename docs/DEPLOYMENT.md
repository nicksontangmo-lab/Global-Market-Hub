# Deployment and launch readiness

## Current deployment

- Frontend: `https://global-market-hub-iota.vercel.app` (Vercel project `global-market-hub`, root directory `frontend`)
- API: `https://global-market-hub-api.vercel.app` (Vercel project `global-market-hub-api`, root directory `backend`)
- The frontend production API URL is configured as `https://global-market-hub-api.vercel.app/api`.
- The API's allowed frontend origin is configured as `https://global-market-hub-iota.vercel.app`.
- Both projects were redeployed after these values were corrected. Confirm current deployments in Vercel before a future release.

## Safe production updates

- Keep the current production deployments serving traffic while a change is built. Use a Vercel preview deployment to inspect frontend changes before promoting them.
- The repository's GitHub quality workflow builds the frontend and runs the API checks on pull requests and pushes to `main`. Do not promote a release with a failed check.
- For changes that need database columns or functions, add the compatible database change first, deploy the API, then deploy the frontend. Keep old and new application versions compatible during the rollout.
- Use additive database changes first. Delay renames, drops, and other breaking cleanup until the deployed code no longer uses the old schema and a verified backup exists.
- Do not stop or replace the current production service manually during an update. If the new deployment fails its preview or health check, leave the current production deployment active and fix the candidate release.

## Supabase setup

The production database was audited: 14 application tables were present, row level security was enabled on all audited tables, database functions were present, and the `product-images` bucket existed. Migration 021's public catalogue eligibility policy was applied and verified. On 2026-12-26, migrations 022 and 023 ran successfully in the production SQL Editor, and migration 024's grants were applied to fix server access. A verification query found no public tables missing `SELECT`, `INSERT`, `UPDATE`, or `DELETE` for `service_role`. The Supabase migration ledger table is absent, so the database still cannot establish a trustworthy applied-through migration number. Do not blindly replay migrations 001 through 021; compare the live schema and apply only migrations confirmed missing through the project's controlled process.

The frontend and API resolve to Supabase project `emignwrcksstszdxezyb`. On 2026-12-24, the API health request returned HTTP 503 because `service_role` lacked PostgreSQL object privileges on `profiles`, despite bypassing RLS. The backend health probe sends modern `sb_secret_...` keys only in the `apikey` header; legacy JWT `service_role` keys retain the bearer header. After configuring the Vercel API project with a replacement server key and applying migration 024 grants, a fresh production health request returned `{"status":"ok","service":"global-market-hub-api","database":"ok","databaseProject":"emignwrcksstszdxezyb"}`.

The rotated key is configured only as the Vercel API project's production `SUPABASE_SECRET_KEY`; `SUPABASE_URL` points to the same project. On 2026-12-26, the exposed Supabase secret keys named `default` and `vercel_api_production` were revoked after confirming the rotation key remained active. Keep the remaining credential server-side and never grant public `anon` access to `profiles` to work around an API error. The Vercel CLI does not allow production secret values to be pulled locally.

Supabase Auth now uses `https://global-market-hub-iota.vercel.app` as the production Site URL. New user signups and email confirmation are enabled. The allow list includes the production callbacks `/account`, `/seller/login`, and `/reset-password`, plus the existing local development callback. Signup flows return to the correct buyer or seller sign-in page after email confirmation. The Supabase Auth SMTP page currently shows custom SMTP disabled; add and verify a production mail provider before relying on signup and password recovery for customers. SMTP setup needs the operator's verified sender domain, sender address, and provider credentials.

Migrations 002 and 004 create the `product-images` bucket and restrict uploads to authenticated active sellers. Verify these policies after any database change.

Migrations 022 and 023 were applied successfully in production on 2026-12-26. Migration 023 provides permission-checked category RPCs for authorized admin and sub-admin category management. Local `backend/.env` is absent, so `npm run dev:api` exits until a server-side key is configured locally.

## Required before full commercial launch

- Configure a production email sender/provider and test delivery, recovery-link navigation, password update, and subsequent sign-in with an account you control. Also test signup and profile creation with separate buyer and seller accounts.
- Confirm the initial administrator and role provisioning through an authorized operator; never promote an account from client-controlled signup data.
- Publish the operator's legal business name, contact channel, applicable terms, privacy details, and any local disclosures. The current privacy notice says the operator should provide current contact details.
- Decide whether checkout remains a manual seller-confirmed request or needs a supported online payment provider. The current site does not charge buyers, reserve stock, or produce a paid order.
- If automated email or overdue reminders are required, configure a mail provider and a scheduled job with a protected credential; the current notifications are in-app only and there is no scheduled reminder service.
- The Supabase project is on the Free plan, which does not include project backups. Upgrade to a plan with scheduled backups or arrange an operator-managed backup process, then perform a restore drill before storing business-critical data.

Never put the Supabase secret key in a `VITE_` variable. Keep `SUPABASE_SECRET_KEY` server-side and configure CORS with the exact frontend HTTPS origin.
