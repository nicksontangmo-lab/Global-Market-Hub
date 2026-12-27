# Architecture

- React and Vite frontend under `frontend/`
- Supabase Auth, PostgreSQL, Storage, and row-level security for app data
- Frontend data access uses `@supabase/supabase-js` from `frontend/src/lib/supabase.js`
- Permission-checked Postgres functions handle actions that need an atomic privileged operation
- Centralized application routes under `frontend/src/routes/`
- Buyers browse and submit enquiries without accounts
- Sellers manage their own listings and protected dashboard records
- Administrators approve sellers and manage products, enquiries, sales, commissions, and permissions
- Sub-administrator permissions are enforced by Supabase functions and row-level security
