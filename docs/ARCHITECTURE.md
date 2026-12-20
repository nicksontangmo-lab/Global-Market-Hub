# Architecture

- React/Vite frontend under `frontend/`
- Role-specific frontend screens grouped under `frontend/src/pages/admin/`, `frontend/src/pages/buyer/`, and `frontend/src/pages/seller/`
- Express API under `backend/`
- Supabase PostgreSQL and RLS under `database/`
- Role protection middleware under `backend/src/middleware/`
- Centralized application routes under `frontend/src/routes/`
- Buyers browse and submit enquiries without accounts
- Sellers manage only their own products and protected dashboard records
- Administrators approve sellers, manage products/enquiries/sales/commissions and permissions
- Sub-administrators are constrained by explicit backend permission checks
