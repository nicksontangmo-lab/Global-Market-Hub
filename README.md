# GLOBAL MARKET HUB

A complete-stack React, Express and Supabase implementation for a multi-vendor marketplace.

Role-specific frontend screens are grouped at `frontend/admin/`, `frontend/buyer/`,
and `frontend/seller/`. Shared routing, components, styles and API services live in
`frontend/src/`.

## Installation

Requirements: Node.js 20+, npm and a Supabase project.

```powershell
npm run install:all
copy frontend\.env.example frontend\.env
copy backend\.env.example backend\.env
```

Fill in the environment values in `frontend/.env` and `backend/.env`.

In Supabase, open the SQL Editor and run migrations in order:

```text
database/migrations/001_initial_schema.sql
database/migrations/002_storage_and_views.sql
database/migrations/003_record_sale_transaction.sql
database/migrations/004_tighten_client_privileges.sql
database/migrations/005_confirm_commission_payment.sql
database/migrations/006_order_management.sql
database/migrations/007_privacy_policy_acceptance.sql
database/migrations/008_optional_order_email.sql
database/migrations/009_anonymous_visit_analytics.sql
database/migrations/010_category_positioning.sql
database/migrations/011_product_availability.sql
database/migrations/012_security_hardening.sql
database/migrations/013_repair_catalogue_columns_and_seed_categories.sql
database/migrations/014_public_catalogue_select_grants.sql
database/migrations/015_current_privacy_policy_version.sql
database/migrations/016_require_available_products_for_sales.sql
database/migrations/017_minimize_public_data_api_access.sql
database/migrations/018_seller_application_profile.sql
database/migrations/019_require_complete_seller_applications.sql
database/migrations/020_rename_categories_with_products.sql
database/migrations/021_public_catalogue_eligibility.sql
database/migrations/022_sub_admin_display_name.sql
database/migrations/023_admin_category_rpc.sql
database/migrations/024_service_role_object_grants.sql
```

Migration 007 requires new accounts to accept the current Privacy and Confidentiality Policy and records its version and acceptance time.
Migration 008 lets buyer enquiries and checkout order requests use a phone number without requiring a buyer email address.
Migration 009 adds the site-visit statistics used by the admin dashboard. Migrations 010 and 011 add category ordering and product availability fields used by the live marketplace. Migration 012 closes signup-role escalation and direct Data API permission bypasses. Migration 013 repairs catalogue columns and seeds starter categories. Migration 014 grants read-only catalogue access to publishable-key roles while preserving row-level security. Migration 015 aligns signup validation with the current privacy policy version. Migration 016 prevents recording sales for unavailable products. Migration 017 limits publishable-key access to the profile and public catalogue reads required by the frontend. Migration 018 saves seller application details for review in the admin dashboard. Migration 019 validates required seller application fields at signup without changing existing accounts. Migration 021 limits public product reads to available items from approved sellers. Apply all migrations before production.

Migration 002 creates and configures the `product-images` Storage bucket; migration 004 restricts image uploads to authenticated active sellers. Migration 020 lets administrators rename categories while keeping existing products assigned to that category. Migrations 022 and 023 support sub-admin labels and permission-checked category management. Migration 024 grants database object privileges to the server-only `service_role`, including future objects. Apply migrations 001 through 024 in order for a new project; for an existing production database, inspect its live schema and apply only missing migrations.

## Quick preview

From this project folder, run:

```powershell
npm run dev
```

The frontend opens at http://localhost:5173. Without Supabase credentials, it shows an empty catalogue and explains that live marketplace data is unavailable. Configure Supabase and apply all migrations to use live data. For phone testing on the same Wi-Fi, the frontend defaults to the computer's hostname on API port 4000; start the API and allow local network access through the computer firewall.

Buyers can browse the marketplace without an account. **Seller sign in** opens the seller sign-in screen; seller and administrator accounts use their registered credentials. Without Supabase credentials, authentication and live data features remain unavailable.

## Start the full app

```powershell
npm run dev:frontend
npm run dev:api
```

Frontend: http://localhost:5173  
API: http://localhost:4000/api  
Health: http://localhost:4000/api/health

## First administrator

Register normally, then run this in Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR_AUTH_USER_UUID';
```

Use the trusted owner account only.

## Environment variables

Frontend:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (the client also accepts the legacy `VITE_SUPABASE_ANON_KEY`)
- `VITE_API_URL`

If `VITE_API_URL` is empty, local development uses the current hostname on port 4000 and production uses the same origin. For the two-project Vercel setup below, set it to the API project's public URL ending in `/api` before deploying the frontend.

Backend:
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `PORT`
- `FRONTEND_ORIGIN`

Get the publishable key from the Supabase project's API settings. Keep `SUPABASE_SECRET_KEY` only in the Vercel API project's server-side environment; never expose it in frontend code or any `VITE_` variable.

## Vercel deployment

Deploy two Vercel projects from this repository. For the frontend project, set Root Directory to `frontend` and use the Vite preset. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_URL=https://<api-project-domain>/api`.

For the API project, set Root Directory to `backend` and use the Express preset. Add `SUPABASE_URL`, the Supabase `SUPABASE_SECRET_KEY`, and `FRONTEND_ORIGIN` set to the frontend project's exact HTTPS origin. Vercel deploys the Express app as a Function. For the current live deployment, see [deployment and launch readiness](docs/DEPLOYMENT.md) for the audited database state and remaining operator checks. Never assume production migration history from filenames alone.

## Tests

```powershell
npm test
npm run build
```

The commission unit tests cover percentage/fixed calculations and the exact 48-hour deadline.
Live Supabase integration tests require real project credentials and seeded accounts.
