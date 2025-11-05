Local & Production Setup — Full steps to persist data and run the app

This file explains step-by-step how to set up the project on a new laptop, how to ensure plant/product data is inserted and persisted in a Postgres DB (Neon or any hosted Postgres), and recommended production steps so data remains permanent.

IMPORTANT: Do NOT commit secrets (DATABASE_URL, API keys) to git. Use environment variables or your host's secret manager.

Prerequisites
- Node.js 18+ installed
- npm (or yarn)
- psql client (optional but recommended) for running SQL files directly
- A hosted Postgres (Neon, Heroku Postgres, Supabase, etc.) or local Postgres instance

Files referenced in the repository
- database/schema_postgres.sql  — curated Postgres schema (run once)
- database/migrate-to-postgres.js — seed script that inserts sample plants & sample users (idempotent-ish)
- scripts/check-plants.js — helper to print plants_count and sample rows
- server/lib/db.js — DB initialization (applies schema on connect by default)

1) Clone & install
- git clone <repo-url>
- cd <repo-folder>
- npm ci

2) Prepare and set DATABASE_URL
- Choose a Postgres DB:
  - Recommended: Neon (create a project + database)
  - Alternative: Supabase / Heroku Postgres / local Postgres

- Obtain a connection string (example Neon / Postgres):
  postgresql://USER:PASSWORD@host:port/dbname?sslmode=require&channel_binding=require

- Set it locally in your shell (temporary for the terminal session):
  macOS / Linux:
    export DATABASE_URL="postgresql://USER:PASSWORD@host:port/dbname?sslmode=require&channel_binding=require"
  Windows PowerShell:
    $env:DATABASE_URL = "postgresql://USER:PASSWORD@host:port/dbname?sslmode=require&channel_binding=require"

- (Optional) Add to a local .env file used by your dev tooling (do NOT commit):
  DATABASE_URL="postgresql://USER:PASSWORD@host:port/dbname?sslmode=require&channel_binding=require"

3) Apply schema (run once)
- Recommended to run the SQL file directly with psql to ensure proper creation and no partial failures:
  psql "$DATABASE_URL" -f database/schema_postgres.sql

- If psql is not available you may rely on the app's initDb to apply the schema on connect. The app logs warnings but will generally continue. Running psql directly reduces risk of partial application.

4) Seed the database (run once, idempotent seed)
- Run the migration/seed script which inserts sample plants and sample users:
  node database/migrate-to-postgres.js

- The script uses ON CONFLICT where possible to avoid duplicate inserts. If it logs warnings about triggers already existing you can ignore them; the important part is that the plants are inserted.

5) Verify that products exist
- Use the helper script:
  node scripts/check-plants.js
  - Output: plants_count and a small sample of rows
- Or query directly with psql:
  psql "$DATABASE_URL" -c "SELECT count(*)::int FROM plants;" -c "SELECT id,name FROM plants LIMIT 10;"

6) Run the dev server
- Ensure your terminal has DATABASE_URL set
- npm run dev
- Open http://localhost:5173
- Verify All Plants and Home pages show product cards. The client fetches from /api/plants which reads from the same DB via server/lib/db.js

7) Prevent accidental schema re-creation on server start (recommended)
- The current server/lib/db.js attempts to apply schema_postgres.sql on each init. For production you should only run schema migration once.
- Option A (quick): before starting the server for production set SKIP_SCHEMA_APPLY=1
  export SKIP_SCHEMA_APPLY=1
  // Or set this environment variable in your host provider for production
- Option B (code change): modify server/lib/db.js to only attempt schema apply when explicitly requested by an env var like RUN_SCHEMA_ONCE=1

8) Make seeding & migrations part of CI/CD (recommended)
- Add a deploy job to run migration scripts once during deployment (GitHub Actions example):
  - name: Run DB Migrations
    env:
      DATABASE_URL: ${{ secrets.DATABASE_URL }}
    run: node database/migrate-to-postgres.js

This ensures that when you deploy the app, the schema and initial data exist and are not dependent on the server automatically applying SQL at runtime.

9) Backups & production safety
- Use Neon / Supabase / Host-managed DB and enable automated backups and point-in-time recovery if available.
- Add monitoring & alerts (Sentry/Prometheus). Add a small health endpoint that checks DB connectivity.

10) If you need me to run the seed here (platform constraints)
- I can run the seed using the DATABASE_URL you provided only if you explicitly permit me to set that env in the runtime. I cannot use credentials pasted into chat. If you say "Permit DevServerControl", I will set DATABASE_URL and run the schema + seed and return plants_count and sample rows. Otherwise run steps 2-5 locally.

Troubleshooting
- If /api/plants gives HTTP 500: check server logs, ensure DATABASE_URL is present in the environment used by the running server, and run node scripts/check-plants.js to confirm connectivity.
- If migration logs warnings about triggers: this usually means schema was applied previously; triggers duplicates are warnings and usually non-fatal. Confirm that rows exist after seeding.
- If no plants are shown in UI: confirm the browser is hitting the same server (check the URL and port), and that the server process has the same DATABASE_URL you used to seed.

Quick checklist for a new laptop (one-liner summary):
1) git clone && cd repo
2) npm ci
3) export DATABASE_URL=... (Your Postgres)
4) psql "$DATABASE_URL" -f database/schema_postgres.sql
5) node database/migrate-to-postgres.js
6) node scripts/check-plants.js
7) npm run dev and verify UI

If you want, I can also create a small shell script (scripts/bootstrap-local.sh) that automates steps 3–6 on macOS/Linux (you will still need to export DATABASE_URL before running). Say “Create bootstrap script” and I will add it.