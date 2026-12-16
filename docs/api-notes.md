# API notes

Base address: `http://localhost:8000` in development (`NEXT_PUBLIC_API_URL` in the frontend).

## Conventions

**Format.** Every answer is JSON, except the CSV export:

```json
{ "success": true, "data": { }, "message": "OK" }
```

**Field errors.** When the form data is wrong the status is `422`, `success` is `false`, and `data` holds one message per field:

```json
{ "success": false, "data": { "sku": "This SKU already exists" }, "message": "Please correct the errors below" }
```

**Status codes.**

| Code | Meaning |
|---|---|
| 200 / 201 | Done / created |
| 204 | Answer to the browser's permission check (OPTIONS) |
| 401 | Not logged in (or the account was disabled) |
| 403 | Logged in, but not allowed (staff doing an admin action, or a missing CSRF header) |
| 404 | The record or the route does not exist |
| 409 | Conflict (for example deleting a category that still has products) |
| 422 | The data sent is not valid |
| 429 | Too many failed login attempts |
| 500 | Server error (details are only in the server log) |

**Sessions.** Login creates a session cookie (HttpOnly, SameSite=Lax, Secure on HTTPS). The frontend must send requests with `credentials: "include"`.

**CSRF protection.** Every `POST`, `PUT`, `PATCH` and `DELETE` must send the header `X-Requested-With: XMLHttpRequest`, otherwise the answer is `403 Invalid request`. `frontend/lib/api.js` does this for every call.

**Pages.** List endpoints return `{ items, total, page, pages }`.

**Roles.** `admin` can do everything. `staff` cannot use the endpoints marked "admin only".

## Auth

| Method | Address | Notes |
|---|---|---|
| POST | `/api/auth/login` | Body: `email`, `password`. Five wrong tries in 15 minutes for the same email and IP give `429`. |
| GET | `/api/auth/me` | The logged-in user: `id`, `name`, `email`, `role`. |
| POST | `/api/auth/logout` | Ends the session. |

## Dashboard

| Method | Address | Notes |
|---|---|---|
| GET | `/api/dashboard/summary` | Query: `days` = 7, 30 or 90. Returns totals, `growth` percentages (null when there is nothing to compare with), `currency`. |
| GET | `/api/dashboard/recent-orders` | The 5 newest orders. |
| GET | `/api/dashboard/top-products` | The 4 best sellers (cancelled orders are not counted). |
| GET | `/api/dashboard/sales-overview` | Query: `year` (this year or last year). 12 months of sales. |
| GET | `/api/dashboard/recent-activity` | The 5 newest activity log lines. |

## Products

| Method | Address | Notes |
|---|---|---|
| GET | `/api/products` | Query: `search`, `page`, `limit` (1 to 100), `sort` (`newest`, `name`, `price_low`, `price_high`, `stock_low`), `category_id`, `status`. |
| GET | `/api/products/{id}` | One product. |
| POST | `/api/products` | Body: `name`, `sku`, `category_id`, `price`, `stock`, `status`. |
| PUT | `/api/products/{id}` | Same body as create. |
| DELETE | `/api/products/{id}` | **Admin only.** `409` if the product is used in an order. |

## Categories

| Method | Address | Notes |
|---|---|---|
| GET | `/api/categories` | All categories with `products_count`. |
| POST | `/api/categories` | Body: `name`, `description`. The slug is made from the name. |
| PUT | `/api/categories/{id}` | Same body. |
| DELETE | `/api/categories/{id}` | **Admin only.** `409` if it still has products. |

## Orders

| Method | Address | Notes |
|---|---|---|
| GET | `/api/orders` | Query: `status`, `search`, `date_from`, `date_to` (YYYY-MM-DD), `page`. |
| POST | `/api/orders` | Body: `customer_name`, `items` = `[{ "product_id": 1, "quantity": 2 }]`. Runs in a transaction: the order, its items and the stock reduction are saved together or not at all. |
| GET | `/api/orders/{id}` | Order with its `items` and `next_statuses`. |
| PATCH | `/api/orders/{id}/status` | Body: `status`. Only allowed steps work (below). Cancelling puts the stock back. |
| GET | `/api/orders/pending-count` | `{ "pending": 3 }` for the sidebar badge. |

Allowed status steps:

```
pending     -> processing, cancelled
processing  -> shipped, cancelled
shipped     -> delivered
delivered   -> (final)
cancelled   -> (final)
```

## Users (admin only)

| Method | Address | Notes |
|---|---|---|
| GET | `/api/users` | Query: `search`, `page`. Never returns the password hash. |
| POST | `/api/users` | Body: `name`, `email`, `password` (8 to 72 characters), `role`, `status`. |
| PATCH | `/api/users/{id}` | Body: `name`, `role`, `status`. An admin cannot demote or disable themselves. |

## Reports

| Method | Address | Notes |
|---|---|---|
| GET | `/api/reports/sales` | Query: `from`, `to` (at most 2 years apart), `group` (`day` or `month`). Returns `summary`, `series`, `by_status`. |
| GET | `/api/reports/export` | Same query. Returns a CSV file. |

## Profile (the logged-in user only)

| Method | Address | Notes |
|---|---|---|
| PATCH | `/api/profile` | Body: `name`. |
| POST | `/api/profile/password` | Body: `current_password`, `new_password`, `confirm_password`. |

## Activity, settings, search and notifications

| Method | Address | Notes |
|---|---|---|
| GET | `/api/activity` | **Admin only.** Query: `entity_type`, `user_id`, `page` (20 per page). |
| GET | `/api/settings` | `company_name`, `currency`, `default_period`. |
| PATCH | `/api/settings` | **Admin only.** Send any of the three settings. |
| GET | `/api/search` | Query: `q` (2 to 60 characters). Products, orders, categories, and users (admin only), 5 each. |
| GET | `/api/notifications` | `count`, pending orders and low-stock products. |
| GET | `/api/health` | Checks that PHP and the database work. No login needed. |