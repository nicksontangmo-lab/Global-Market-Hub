# Database

For a new Supabase project, run SQL migrations in numeric filename order. For an existing project, inspect its live schema and apply only migrations that are missing; do not replay earlier migrations blindly.

Migrations create the profiles, sellers, categories, products, enquiries, sales, commission, notification, permission, and settings tables, along with RLS, triggers, indexes, and Storage policies. Migration `021_public_catalogue_eligibility.sql` limits public product rows to available listings from approved sellers. Migration `023_admin_category_rpc.sql` provides permission-checked category management. Migration `025_supabase_direct_frontend.sql` adds the grants, policies, and authenticated RPCs used by the Supabase-only frontend.

The browser uses the Supabase anon key, never a service role key. The anon key is safe to publish only with the database row-level policies enabled. See [SUPABASE_SETUP.md](../SUPABASE_SETUP.md) for the expected catalogue schema and public read policies.

The `product-images` bucket is configured by migration `002_storage_and_views.sql`; migration `004_tighten_client_privileges.sql` restricts image writes to authenticated active sellers in their own user folder.
