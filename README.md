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
```

Migration 007 requires new accounts to accept the current Privacy and Confidentiality Policy and records its version and acceptance time.
Migration 008 lets buyer enquiries and checkout order requests use a phone number without requiring a buyer email address.
Migration 009 adds the site-visit statistics used by the admin dashboard. Migrations 010 and 011 add category ordering and product availability fields used by the live marketplace. Migration 012 closes signup-role escalation and direct Data API permission bypasses; run it before production.

Migration 002 creates and configures the `product-images` Storage bucket and its upload policies.

## Quick preview

From this project folder, run:

```powershell
npm run dev
```

The frontend opens at http://localhost:5173. Without Supabase credentials, it shows a sample marketplace preview. Add the credentials below and apply all migrations to connect live data. For phone testing on the same Wi-Fi, the frontend defaults to the computer's hostname on API port 4000; start the API and allow local network access through the computer firewall.

In this local development preview, **Sign in** opens the buyer sign-in page. If Supabase is not configured, sign-in is disabled and the page explains which environment variables to set; choose **Open local interface preview** to view buyer, seller, or admin screens without creating an account. Preview data is not saved, and this shortcut is disabled in production builds.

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

If `VITE_API_URL` is empty, development uses the current hostname on port 4000 and production uses `https://global-market-hub-f8pa.onrender.com`. Set `VITE_API_URL` only when deploying to a different API URL (with or without `/api`).

Backend:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PORT`
- `FRONTEND_ORIGIN`

Get the publishable key from the Supabase project's API settings. Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or any `VITE_` environment variable; configure it only in the backend environment.

## Tests

```powershell
npm test
npm run build
```

The commission unit tests cover percentage/fixed calculations and the exact 48-hour deadline.
Live Supabase integration tests require real project credentials and seeded accounts.
