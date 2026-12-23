# Sabari Aluminium: Quotation Management System

A web app for making aluminium fabrication quotations: enter sizes in feet and inches, get exact prices, then save, print on letterhead, download as PDF or share on WhatsApp.

Built with React, TypeScript, Vite, Tailwind CSS and Supabase (PostgreSQL, login and file storage). The reasons behind the design are in [docs](docs/README.md).

## What you need

- [Node.js](https://nodejs.org) 22 or newer
- A Supabase project ([supabase.com](https://supabase.com)), owned by the business

## 1. Set up the database

1. Create a Supabase project. Keep the database password in a password manager.
2. Open **SQL Editor** and run these files one at a time, in this order:
   1. `supabase/migrations/20261223000001_schema.sql`
   2. `supabase/migrations/20261223000002_security.sql`
   3. `supabase/migrations/20261223000003_functions.sql`
   4. `supabase/migrations/20261223000004_manage_lists_and_staff.sql`
   5. `supabase/migrations/20261223000005_data_checks.sql`
   6. `supabase/seed.sql` (company details, 13 products and one template)
3. In **Authentication**, turn **off** "Allow new users to sign up", and set the minimum password length to 10.
4. In **Authentication → URL Configuration**, set the Site URL to the app's address. Add `http://localhost:5173/reset-password` and `https://YOUR-ADDRESS/reset-password` as redirect URLs.
5. In **Authentication → Users**, add the owner's login. Then run this once in the SQL Editor, with their email:

   ```sql
   update public.profiles
   set role = 'admin', is_active = true, full_name = 'Owner name'
   where email = 'owner@example.com';
   ```

   New logins cannot see anything until they are made active. Everyone else is added in the app, under **Settings → Staff**.

6. **Staff function:** adding staff from the app uses one small server function. Deploy it once from this folder, and again if it changes. `YOUR-PROJECT-REF` is the code in the project's address:

   ```bash
   npx supabase login
   npx supabase functions deploy staff --project-ref YOUR-PROJECT-REF
   ```

   Supabase gives the function its keys automatically; there is nothing to copy. Until it is deployed, logins can still be created in the Supabase dashboard and switched on in the app.

7. For password-reset emails, connect an email (SMTP) service in Supabase. The built-in one is only for testing.

## 2. Run it on a computer

```bash
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` before starting, using the project URL and the **anon / publishable** key from the Supabase API settings. Never put the service role key here or in any app file. Then open http://localhost:5173.

| Setting | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Anon / publishable key |

## 3. Put it online

The app builds to plain files, so any static host works. Settings for all hosts: build command `npm run build`, output folder `dist`, and the two settings above as environment variables.

- **Cloudflare Pages or Netlify:** page redirects and security headers are read from `public/_redirects` and `public/_headers`.
- **Vercel:** they are read from `vercel.json`.

If Supabase uses a custom domain, add it to `Content-Security-Policy` in both `public/_headers` and `vercel.json`, or the app cannot connect.

After the first deployment, go through "Checks on the live Supabase project" and "Owner checks" in the [test plan](docs/11-test-plan.md).

## Checks

| Command | What it does |
| --- | --- |
| `npm test` | All automated tests. The database tests run in a built-in PostgreSQL, so nothing needs installing. |
| `npm run typecheck` | TypeScript |
| `npm run lint` | Code rules |
| `npm run build` | Production build |

## Folders

```
src/
  app/         Routes and page layout
  components/  Shared form fields, dialogs and tables
  domain/      Calculations, amount in words and validation (no screen code)
  features/    One folder per area: quotations, customers, products, settings, dashboard, auth
  lib/         Supabase client, dates, CSV and small helpers
  pdf/         Quotation PDF
supabase/      Database migrations, starting data and the staff function
tests/         Database and PDF tests
docs/          Requirements, decisions, business rules, security, operations
```

Prices are calculated in `src/domain/calculations.ts` and again by the database in `save_quotation`. A save is refused if they differ, so **change both together**; `tests/db` compares them.

## Known limitations

- An internet connection is needed. Unsaved work is kept in the browser and offered again, but the app does not work offline.
- PDFs print English, ₹ and common symbols. Tamil and other scripts are not supported; the app shows a warning.
- WhatsApp cannot attach a file from a computer. The PDF is downloaded and WhatsApp opens with the message, ready for you to attach it. Phones that support file sharing attach it directly.
- The JSON backup does not include logins or uploaded images. Keep the original logo, letterhead and signature files. After restoring into a new project, older quotations print without their images, and the app says so.
- A4 is the only paper size.
