-- The backend connects with the Supabase secret key, which maps to
-- service_role. RLS bypass does not replace PostgreSQL object privileges.
-- Keep this role server-only; never grant it to anon or authenticated.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Keep future public objects available to the server API as migrations add
-- tables, sequences, and functions.
alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
