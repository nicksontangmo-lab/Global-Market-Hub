# API

Public:
- `GET /api/health`
- `GET /api/categories`
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/enquiries`
- `POST /api/order-requests` — accepts buyer contact details, an optional note, and 1–20 `{ product_id, quantity }` items. Creates one enquiry per item with a shared order reference; checks availability but does not reserve stock or record a sale.

Seller:
- `GET /api/seller/products`
- `POST /api/seller/products`
- `PATCH /api/seller/products/:id`
- `DELETE /api/seller/products/:id`
- `GET /api/seller/dashboard`

Protected by Supabase bearer session and role/permission middleware:
- `/api/admin/overview`
- `/api/admin/sellers`
- `/api/admin/products`
- `/api/admin/enquiries`
- `/api/admin/sales`
- `/api/admin/agreements`
- `/api/admin/commissions`
- `/api/admin/sub-admins`
- `/api/admin/activity`
