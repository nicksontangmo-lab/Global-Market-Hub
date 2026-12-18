# Security deployment notes

## Required before production

- Apply every SQL migration in `database/migrations`, including `012_security_hardening.sql`.
- Run the API with `NODE_ENV=production`, a real HTTPS `SUPABASE_URL`, a server-only `SUPABASE_SECRET_KEY`, and the exact HTTPS frontend origin(s) in `FRONTEND_ORIGIN`.
- Keep the Supabase secret key in the Vercel API project's environment variables. Never put it in a `VITE_` variable, frontend file, or public repository. Rotate it immediately if it has been exposed.
- Serve the website and API over HTTPS. Set the production CORS origin to the deployed site's origin; do not use `*`.
- Create the first administrator only through a trusted Supabase SQL Editor session after registering that account. Signup metadata can no longer grant admin access. For example, verify the email and update only that profile's role to `admin` from the SQL Editor.

The API now checks authentication and permissions on protected routes, validates seller product edits on the server, limits public writes, and returns generic database errors in production. Supabase row policies also prevent sub-admins from using direct Data API calls to bypass their backend permissions.

These changes reduce common attack paths; they cannot guarantee that a public website is impossible to compromise. Keep dependencies and hosting patched, review Supabase Security Advisor findings, and rotate credentials if exposure is suspected.
