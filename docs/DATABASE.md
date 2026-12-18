# Database

Supabase PostgreSQL is configured through `database/migrations/001_initial_schema.sql`.

Core relationships:
- Seller profile to owned products and sales
- Enquiry to optional product
- Sale to sale items and one commission
- Commission to commission agreement and payment audit records
- Profiles to role and granular sub-admin permissions

Apply migrations `001` through `019` in order in a new Supabase project. Existing projects should apply only migrations they have not run; migration `019` updates new seller signup validation and does not rewrite existing account data.
