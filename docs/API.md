# API

All routes are prefixed with `/api`. Protected routes require a Supabase bearer session. Seller and administrator routes also enforce role and, where applicable, sub-administrator permissions.

## Public

- `GET /health`
- `POST /analytics/visit`
- `GET /categories`
- `GET /products`
- `GET /products/:id`
- `POST /enquiries`
- `POST /order-requests`

Order requests accept buyer contact details, an optional note, and 1–20 `{ product_id, quantity }` items. The API creates one enquiry per item under a shared order reference and checks current availability. It does not reserve stock or record a sale.

## Buyer

- `GET /buyer/dashboard`

## Seller

- `GET /seller/products`
- `POST /seller/products`
- `PATCH /seller/products/:id`
- `DELETE /seller/products/:id`
- `GET /seller/dashboard`
- `GET /seller/profile`
- `PATCH /seller/profile`
- `GET /seller/sales`
- `GET /seller/commissions`
- `GET /seller/enquiries`

## Admin

- `GET /admin/overview`
- `GET /admin/sellers`
- `PATCH /admin/sellers/:id/status`
- `DELETE /admin/sellers/:id`
- `GET /admin/products`
- `PATCH /admin/products/:id/status`
- `GET /admin/enquiries`
- `PATCH /admin/enquiries/:id/status`
- `GET /admin/sales`
- `POST /admin/sales`
- `GET /admin/sales/options`
- `GET /admin/agreements`
- `POST /admin/agreements`
- `GET /admin/commissions`
- `PATCH /admin/commissions/:id/paid`
- `GET /admin/categories`
- `POST /admin/categories`
- `PATCH /admin/categories/:id`
- `DELETE /admin/categories/:id`
- `GET /admin/settings` (primary admin)
- `PUT /admin/settings/:key` (primary admin)
- `GET /admin/sub-admins` (primary admin)
- `POST /admin/sub-admins` (primary admin)
- `DELETE /admin/sub-admins/:id` (primary admin)
- `GET /admin/activity` (primary admin)
- `GET /admin/reports`

## Notifications

- `GET /notifications`
- `PATCH /notifications/:id/read`
