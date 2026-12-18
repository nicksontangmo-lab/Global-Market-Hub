-- Minimize direct PostgREST access. The frontend needs only catalogue reads and
-- an authenticated user's own profile; every write and staff workflow goes
-- through the server-side API using its secret key.
revoke all privileges on all tables in schema public from anon, authenticated;

grant select on table public.categories, public.products to anon, authenticated;
grant select on table public.profiles to authenticated;

-- Keep future public-schema objects closed to publishable-key roles by default.
alter default privileges in schema public
  revoke all privileges on tables from anon, authenticated;
