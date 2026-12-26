# Database

For a new project, run migrations `001` through `024` in filename order in the Supabase SQL Editor. Existing projects should apply only migrations confirmed missing from their live schema. Several later migrations also repair earlier catalogue setup where needed.

The migration creates profiles, sellers, categories, products, enquiries, sales, sale items,
commission agreements, commissions, commission payments, permissions, notifications,
activity logs and platform settings. It also creates indexes, triggers and baseline RLS policies.
Migration `007_privacy_policy_acceptance.sql` requires affirmative acceptance of the current Privacy and Confidentiality Policy at signup and stores the accepted version and timestamp on the profile.
Migration `008_optional_order_email.sql` makes email optional on buyer enquiries and order requests; these buyer forms collect a Cameroon phone number instead.
Migration `009_anonymous_visit_analytics.sql` stores daily aggregate site visits and page groups without visitor identifiers or personal analytics data. Apply it in Supabase before using the admin traffic panel.
Migration `013_repair_catalogue_columns_and_seed_categories.sql` safely ensures catalogue ordering and product availability columns exist, creates their indexes, and seeds the six starter categories without overwriting existing categories. It is safe to apply to production even if migrations `010` and `011` were already applied.
Migration `014_public_catalogue_select_grants.sql` grants only `SELECT` on categories and products to publishable-key roles. Existing row-level security policies continue to limit public visibility; clients receive no write privileges from this migration.
Migration `015_current_privacy_policy_version.sql` aligns the signup trigger with the policy version currently sent by the frontend (`2026-12-17`). Apply it after migration 012 so it preserves hardened signup-role handling.
Migration `016_require_available_products_for_sales.sql` updates the sale transaction so it refuses inactive sellers and products that are hidden, unavailable, or out of stock.
Migration `017_minimize_public_data_api_access.sql` revokes direct publishable-key access to private tables and views; it keeps only frontend profile and catalogue reads. API writes continue through the server-side Supabase secret key.
Migration `018_seller_application_profile.sql` saves the applicant's name, international WhatsApp number, business name, description and location when seller signup creates their profile. It requires a valid country-coded WhatsApp number so admins can open a chat directly from the seller review page. Apply it before accepting seller applications.
Migration `021_public_catalogue_eligibility.sql` limits direct product reads to listings that are active, available and owned by an approved seller. It aligns the database row-level security rules with the filters enforced by the API.
Migration `022_sub_admin_display_name.sql` adds an optional internal label for sub-admins. It does not change account names or existing profile data.
Migration `023_admin_category_rpc.sql` adds permission-checked category management functions and a minimal public marketplace availability read. Category writes remain closed to direct table access; the RPC checks the signed-in admin role or the sub-admin's `products` permission, protects categories that still have products, and keeps at least one active category.
Migration `024_service_role_object_grants.sql` grants the server-only `service_role` access to public tables, sequences, and functions and sets matching defaults for future objects. RLS remains in place for publishable-key roles; never expose the secret key to a browser.

Storage: migration `002_storage_and_views.sql` creates the public `product-images` bucket, sets a 5 MB image limit and MIME allowlist, and migration `004_tighten_client_privileges.sql` restricts uploads, updates and deletes to authenticated active sellers storing files under their own user ID folder. Store public image URLs in product `image_url`/`images` fields.

After applying the necessary migrations, confirm that signup creates a matching `profiles` row (and a `sellers` row for seller signup), that eligible products and categories can be read with the publishable key, and that authenticated app requests to the API work. The API requires its own server-side `SUPABASE_URL` and `SUPABASE_SECRET_KEY`; frontend credentials alone do not configure it. Production currently has no trustworthy migration ledger, so compare live schema before applying new migrations and record applied migrations only through the project's controlled process.
