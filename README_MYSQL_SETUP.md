# Run locally with XAMPP (MySQL)

This project was converted to use MySQL (XAMPP) instead of Supabase.

Quick steps:

1. Install and start XAMPP. Start Apache and MySQL (default: root user, no password).
2. Ensure Node.js is installed.
3. Copy env example:

   cp .env.example .env

   Edit `.env` if you need to override DB connection:

   DB_HOST=localhost
   DB_PORT=3307
   DB_USER=root
   DB_PASS=
   DB_NAME=greenheaven
   JWT_SECRET=change_this_in_development

4. Install dependencies:

   npm install

5. Initialize database schema (the server will attempt to auto-create database/tables on first run). To run migration script manually:

   node ./database/migrate-to-mysql.js

6. Start the dev server (project uses vite):

   npm run dev

7. Open the app in your browser (usually http://localhost:5173). API endpoints are available at http://localhost:5173/api/* and will connect to MySQL at localhost:3307.

OTP and Email (SMTP):

- To enable OTP email sending, configure SMTP in your .env file (copy from .env.example):
  - For Gmail use GMAIL_USER and GMAIL_APP_PASSWORD (app password required).
  - Or configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD for your SMTP provider.
  - Alternatively, set SENDGRID_API_KEY to use SendGrid.
- The server stores OTPs in the database (table: otp_codes) and emails the numeric code to the user. OTPs are not shown in the UI.
- If no SMTP is configured, the OTP will be generated and stored in the database but not emailed; check server logs for demo OTP when DEMO_MODE=true.

Notes:
- The server/lib/db.js will create the `greenheaven` database and apply `database/schema_mysql.sql` if present.
- Auth is email + password with HTTP-only cookie-based session (JWT).
- Google OAuth endpoint placeholder is available at `/api/auth/google` — implement provider credentials and passport.js if you need OAuth.

Security:
- For production, set a strong JWT_SECRET and secure DB credentials.
- Remove demo/test accounts.

If anything fails, check logs and ensure MySQL is running and accessible on port 3306.
