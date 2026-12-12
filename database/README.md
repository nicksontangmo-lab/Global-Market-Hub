# Database

For a new project, run migrations `001` through `014` in filename order in the Supabase SQL Editor. Existing projects should apply any migrations they have not yet run.

The migration creates profiles, sellers, categories, products, enquiries, sales, sale items,
commission agreements, commissions, commission payments, permissions, notifications,
activity logs and platform settings. It also creates indexes, triggers and baseline RLS policies.
Migration `007_privacy_policy_acceptance.sql` requires affirmative acceptance of the current Privacy and Confidentiality Policy at signup and stores the accepted version and timestamp on the profile.
Migration `008_optional_order_email.sql` makes email optional on buyer enquiries and order requests; these buyer forms collect a Cameroon phone number instead.
Migration `009_anonymous_visit_analytics.sql` stores daily aggregate site visits and page groups without visitor identifiers or personal analytics data. Apply it in Supabase before using the admin traffic panel.
Migration `013_repair_catalogue_columns_and_seed_categories.sql` safely ensures catalogue ordering and product availability columns exist, creates their indexes, and seeds the six starter categories without overwriting existing categories. It is safe to apply to production even if migrations `010` and `011` were already applied.
Migration `014_public_catalogue_select_grants.sql` grants only `SELECT` on categories and products to publishable-key roles. Existing row-level security policies continue to limit public visibility; clients receive no write privileges from this migration.

Storage:
1. Create a public or controlled `product-images` bucket.
2. Restrict uploads to authenticated active sellers.
3. Store public image URLs in product `image_url`/`images` fields.
