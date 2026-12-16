# Setup guide (local development)

## 1. What you need

| Tool | Version |
|---|---|
| PHP | 8.2 or newer (with the `pdo_mysql` and `mbstring` extensions) |
| MySQL | 8.0 or newer (MariaDB 10.4+ works too; XAMPP includes it) |
| Node.js | 20 or newer, with npm |
| Git | any recent version |

## 2. Get the code

```
git clone <your-repository-address>
cd etco-dashboard
```

## 3. Create the database

1. Start MySQL (in XAMPP, press Start next to MySQL).
2. Open phpMyAdmin and import these files, in this order:
   1. `database/schema.sql` (creates the database `etco_dashboard` and all tables)
   2. `database/migrations/001_performance_and_security.sql` (indexes and the login rate-limit table)
   3. `database/seed.sql` (optional: sample categories, products and orders for testing)

The sample data is only for development. Do not import `seed.sql` on a live server.

## 4. Configure the backend

1. Copy `backend/.env.example` to `backend/.env`.
2. Open `backend/.env` and set the database values and `FRONTEND_ORIGIN` (for local work: `http://localhost:3000`).
3. Make sure the line `require_once __DIR__ . '/../config/env.php';` is at the top of `backend/public/index.php`, above the CORS lines.

`backend/.env` is ignored by Git. Never commit it.

## 5. Create the first admin

From the `backend` folder:

```
php scripts/create_admin.php "Your Name" you@example.com
```

Type a password when asked (at least 8 characters). The script refuses to run from a web browser, and it never stores the password anywhere except as a hash in the database.

## 6. Run the backend

```
cd backend
php -S localhost:8000 -t public
```

Open http://localhost:8000/api/health. You should see `"message":"Database connected"`.

## 7. Run the frontend

```
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local`, then:

```
npm run dev
```

Open http://localhost:3000 and sign in with the admin you created.

## 8. Everyday start-up

You need three things running: MySQL, the PHP server (step 6) and the Next.js server (step 7).

## 9. Troubleshooting

| Problem | Most likely cause |
|---|---|
| `/api/health` shows "Server error" | MySQL is not running, or the values in `backend/.env` are wrong. Look at the PHP terminal: the real error is printed there. |
| Every request from the website fails | `NEXT_PUBLIC_API_URL` is wrong, or `FRONTEND_ORIGIN` does not exactly match the website address. Restart `npm run dev` after changing `.env.local`. |
| Sign in works but every save says "Invalid request" (403) | `frontend/lib/api.js` must send the header `X-Requested-With: XMLHttpRequest` on every request. |
| "Too many failed attempts" | Five wrong passwords in 15 minutes. Wait 15 minutes, or delete the rows of the `login_attempts` table. |
| Login keeps failing in a browser | Clear the cookies for localhost and try again. |