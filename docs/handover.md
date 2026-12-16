# Handover notes

## 1. Roles and permissions

| Action | Admin | Staff |
|---|---|---|
| View dashboard, products, categories, orders, reports | yes | yes |
| Create and edit products and categories | yes | yes |
| Create orders and change order status | yes | yes |
| Delete products and categories | yes | no |
| Users page (create, edit, disable) | yes | no |
| Activity page (full history) | yes | no |
| Save settings | yes | no |
| Change own name and password | yes | yes |

The rules are enforced on the **server** (`requireAdmin` in `backend/public/index.php`). Hiding a button on the screen is only a convenience.

## 2. Creating the first admin safely

```
php backend/scripts/create_admin.php "Your Name" you@example.com
```

The password is typed at the prompt (or set in `ADMIN_PASSWORD` for one command). Nothing is stored in a file. Change the password on the Profile page after the first login. Users are never deleted, they are disabled.

## 3. Environment variables

| Where | Name | Meaning |
|---|---|---|
| backend/.env | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Database connection |
| backend/.env | `FRONTEND_ORIGIN` | The exact website address allowed to call the API (CORS) |
| frontend | `NEXT_PUBLIC_API_URL` | The API address. It is built into the site at `npm run build` time |

## 4. Hosting requirements

- PHP 8.2+ with `pdo_mysql` and `mbstring`; the web server must send every request to `backend/public/index.php`
- MySQL 8+ (or MariaDB 10.4+) and a dedicated database user with rights only on this database
- Node.js 20+ for the frontend (or a host that builds Next.js for you)
- HTTPS on both the website and the API

## 5. Deployment steps

1. **Database.** Create an empty database and a user. Import `schema.sql` and `migrations/001_performance_and_security.sql`. Do not import `seed.sql`.
2. **Backend.** Upload the `backend` folder. Point the web root to `backend/public`. Create `backend/.env` on the server with the real values. In `php.ini` set `display_errors=Off` and `log_errors=On`.
3. **Rewrite rule.** Apache (`backend/public/.htaccess`):

   ```
   RewriteEngine On
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteRule ^ index.php [L]
   ```

   Nginx: `location / { try_files $uri /index.php?$query_string; }`
4. **Frontend.** Set `NEXT_PUBLIC_API_URL`, then `npm ci`, `npm run build`, `npm start` (or deploy with your Next.js host).
5. **Same site rule.** The login cookie uses `SameSite=Lax`, so the website and the API must share the same main domain, for example `app.example.com` and `api.example.com`. Two unrelated domains will break the login.
6. **First admin.** Run `create_admin.php` on the server.
7. **Smoke test.** Open `/api/health`, sign in, create a product, create an order, change its status, sign out.

## 6. Backups

- **Daily database backup** (cron or the host's scheduler):

  ```
  mysqldump --single-transaction -u USER -p DATABASE > backup-YYYY-MM-DD.sql
  ```
- Keep 7 daily and 4 weekly copies, stored **away from the server**.
- Test a restore on another database once a month.
- Back up `backend/.env` in a safe place (not in Git).

## 7. Logging and maintenance

- **Server errors:** the PHP error log (the real cause of any "Server error" is there).
- **Business actions:** the `activity_logs` table and the Activity page.
- **Failed logins:** the `login_attempts` table. Old rows are removed automatically.
- Monthly: update PHP and Node security releases, run `npm audit`, check disk space and the backups.

## 8. Security checklist (from the project plan)

| Item | Status |
|---|---|
| Passwords hashed with `password_hash`, checked with `password_verify` | Done |
| PDO prepared statements, server-side validation | Done |
| Routes protected by login and role | Done |
| CSRF protection for state-changing requests | Done (`X-Requested-With` header) |
| Secure cookies, session regeneration after login and password change | Done |
| Login rate limit, no hint whether an email exists | Done (5 tries in 15 minutes) |
| File uploads | Not used |
| Secrets in environment variables | Done (`backend/.env`) |
| HTTPS | Required at deployment |
| Backups | Plan in section 6 |

## 9. Manual QA checklist

- Sign in, sign out, and open a page after signing out (must go to the login page)
- Staff account: no Users link, no delete buttons, and `403` from the API when forced
- Products and categories: create, edit, delete, empty name, duplicate SKU, delete a used one
- Orders: filters, detail drawer, wrong status step is refused, cancel puts stock back, not enough stock is refused
- Users: weak password refused, duplicate email refused, cannot demote yourself, disabled user is logged out at once
- Reports: wrong dates give a message, CSV opens in Excel
- Profile: wrong current password refused, new password works after sign out
- Every page at phone, tablet and desktop width, and with the keyboard only (Tab, Enter, Esc)

## 10. Final acceptance criteria

| Criterion | Where to check |
|---|---|
| Sign in and sign out | Login page, Sidebar |
| Unauthorized users cannot reach protected APIs or admin actions | QA checklist, staff account |
| Dashboard metrics and chart come from the API | Dashboard |
| Products and categories CRUD | Products, Categories |
| Orders viewed and status changed within the rules | Orders |
| Users and roles managed by an admin | Users |
| Reports with date filters | Reports |
| Settings and profile validate input | Settings, Profile |
| Responsive with loading, error and empty states | All pages |
| Documentation | `README.md` and `docs/` |

## 11. Future improvements

- Password reset by email and two-factor sign in
- Email or push notifications (the bell currently shows pending orders and low stock)
- More export formats (PDF, Excel) and scheduled reports
- Inventory alerts with a setting for the low-stock limit
- Audit log filters by date and action, and export
- Fine-grained permissions per user instead of two fixed roles
- Sign out from all devices