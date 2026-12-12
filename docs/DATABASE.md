# Database

Supabase PostgreSQL is configured through `database/migrations/001_initial_schema.sql`.

Core relationships:
- Seller profile to owned products and sales
- Enquiry to optional product
- Sale to sale items and one commission
- Commission to commission agreement and payment audit records
- Profiles to role and granular sub-admin permissions

Run the migration once in a new Supabase project. Existing projects should use a reviewed incremental migration rather than silently rerunning destructive SQL.
