-- The public catalogue is read directly with the Supabase publishable key.
-- SELECT grants only enable requests to reach Postgres; existing RLS policies
-- still limit categories to active rows and products to public/owned/staff rows.
grant select on table public.categories to anon, authenticated;
grant select on table public.products to anon, authenticated;
