# Security deployment notes

- Keep only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the frontend environment. The anon key is public and is constrained by row-level security.
- Never put a Supabase `service_role` or secret key in frontend code, a `VITE_` variable, or the public repository. If a secret has been exposed, revoke and rotate it in Supabase.
- Apply the database migrations for the current schema, including `025_supabase_direct_frontend.sql`, before deploying frontend features that use its RPCs and grants.
- Keep row-level security enabled on application tables. Review the policies in Supabase Security Advisor after database changes.
- Create the first administrator only through a trusted Supabase SQL Editor session after registering that account. Signup metadata cannot grant administrator access.
- Use HTTPS for the public site and configure Supabase Auth's site URL and redirect allow list with the deployed frontend origin.

Supabase RLS and permission-checked functions are the security boundary for direct browser requests. Keep dependencies and hosting patched, and rotate credentials if exposure is suspected.
