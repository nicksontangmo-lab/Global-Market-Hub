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

## Remaining production work
- Run the migration and storage setup in the live Supabase project
- Seed and test separate buyer, seller, sub-admin and admin accounts
- Add live-account automated tests and verify Storage policies
- Add email notifications and scheduled overdue reminders
- Review RLS and perform a production security audit
