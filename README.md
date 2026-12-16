# ETCO Dashboard

An admin and analytics dashboard for a small business. It manages products, categories, orders and users, shows sales reports, and keeps an activity log.

- **Frontend:** Next.js (App Router), React, Tailwind CSS, Recharts
- **Backend:** PHP 8.2+ REST API (PDO, sessions)
- **Database:** MySQL 8+ (MariaDB 10.4+ also works)

## Features

- Sign in and sign out with a secure session, login rate limit, and CSRF protection
- Two roles: **admin** and **staff** (see `docs/handover.md` for the permissions)
- Dashboard with totals, growth percentages, sales chart, recent orders, top products and latest activity
- Products and categories: create, edit, delete, search, filter, sort and pages
- Orders: filters, detail drawer, controlled status steps, new order with stock handling in a database transaction
- Users (admin only): create, edit, disable
- Reports: date range, grouping by day or month, CSV export
- Profile (change your name and password) and Settings (company name, currency, default period)
- Activity log, global search and a notification bell

## Folder structure

```
etco-dashboard/
  frontend/        Next.js application (the screens)
  backend/         PHP API
    config/        database connection and .env loader
    helpers/       the standard JSON answer
    public/        index.php, the only file the web server opens
    scripts/       command line tools (create the first admin)
  database/        schema.sql, seed.sql and migrations
  docs/            setup, API notes and handover notes
```

## Quick start

1. Create the database and import `database/schema.sql`, then `database/migrations/001_performance_and_security.sql`.
2. Copy `backend/.env.example` to `backend/.env` and fill in the values.
3. Create the first admin: `php backend/scripts/create_admin.php "Your Name" you@example.com`
4. Start the API: `cd backend` then `php -S localhost:8000 -t public`
5. Start the website: `cd frontend`, copy `.env.example` to `.env.local`, then `npm install` and `npm run dev`
6. Open http://localhost:3000

Full instructions are in **docs/setup.md**.

## Documentation

| File | What it explains |
|---|---|
| `docs/setup.md` | Installing and running the project on your computer |
| `docs/api-notes.md` | Every API endpoint, its inputs and its answers |
| `docs/handover.md` | Roles, deployment, backups, security checklist, QA checklist, future work |