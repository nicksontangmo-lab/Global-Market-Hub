# Implemented features

- Public React catalogue, search, category filtering and product detail enquiry UI
- Persistent buyer cart and manual-confirmation order requests; each cart item enters the existing enquiry workflow, with no online payment or stock reservation
- Supabase email/password auth and role-aware navigation
- Seller approval state, product create/edit/remove and own-product isolation
- Admin seller approval/suspension, enquiry management and commission payment confirmation
- Sub-admin role and granular permission metadata
- Public enquiries, sale recording, server-side commission calculation and exactly 48-hour obligations
- Fixed and percentage commission agreements
- Commission payment audit records and activity logging
- Supabase Storage product-image upload support
- Seller profile, sales, commission and notification views
- Protected React routes and role-aware navigation
- Admin workspaces for products, categories, sales, commissions, agreements, sub-admins, reports, settings and activity
- Dedicated seller login/registration, seller product editor, seller enquiry and payment history screens
- Dedicated admin seller approval, enquiry and sale recording screens; buyer catalogue, account and product details
- Supabase migration, indexes, triggers and baseline RLS policies

## Launch checks still outstanding

- Exercise signup, seller application and approval, enquiry/order request, password recovery and role-specific access with separate live accounts. The application code and deployment are present, but a successful live end-to-end account test has not been recorded.
- Confirm Supabase Auth email delivery and the production `/reset-password` redirect allowlist with a mailbox controlled by the operator.
- Review the production Supabase schema against migrations 001–023 before launch. The prior live audit found the application tables, RLS, functions and storage bucket, and migration 021's catalogue policy was applied and verified; the migration ledger was absent, so a complete applied-through history is unavailable. Migrations 022 and 023 remain pending until the live schema is checked and they are applied through the controlled Supabase process.
- Provide operator business/contact details and complete the privacy, terms and local disclosure content before inviting customers.
- Choose and configure an online payment provider if buyers should pay on the site. The current flow requests seller confirmation and does not charge or reserve stock.
- Configure outbound email and scheduled overdue reminders if required. Current notifications are in-app.
- Verify Supabase backup and restore arrangements using the production account.
