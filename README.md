# Sabari Aluminium: Quotation Management System

A web app for making aluminium fabrication quotations: enter sizes in feet and inches, get exact prices, then save, print on letterhead, download as PDF or share on WhatsApp.

Built with React, TypeScript, Vite, Tailwind CSS and Supabase (PostgreSQL, login and file storage). The reasons behind the design are in [docs](docs/README.md).

## What you need

- [Node.js](https://nodejs.org) 22 or newer
- A Supabase project ([supabase.com](https://supabase.com)), owned by the business

## 1. Set up the database

1. Create a Supabase project. Keep the database password in a password manager.
2. From this folder, run one command. `PROJECT-REF` is the 20 letters in the project's address, and the second part is the address the app will have:

   ```bash
   npm install
   npm run go-live -- PROJECT-REF https://YOUR-APP-ADDRESS
   ```

   It logs you in to Supabase in the browser, then sets up the database and starting data, the staff function (used to add staff from the app) and the login settings. Supabase shows each change to the login settings and asks before making it. Run the same command again after an update. Add `--dry-run` to see the steps without doing them.

3. In Supabase, open **Authentication → Users** and add the owner's login. Then run this once in the **SQL Editor**, with their email:

   ```sql
   update public.profiles
   set role = 'admin', is_active = true, full_name = 'Owner name'
   where email = 'owner@example.com';
   ```

   New logins cannot see anything until they are made active. Everyone else is added in the app, under **Settings → Staff**.

4. For password-reset emails, connect an email (SMTP) service in Supabase. The built-in one is only for testing.
5. Fill in `.env` (see the next section), then check the live project:

   ```bash
   npm run check-live -- https://YOUR-APP-ADDRESS
   ```

   It changes nothing. It checks that strangers cannot sign up or read data, that the staff function works and that repeated password guesses are blocked. Leave out the address until the app is online. Logging in from the same network may be refused for about five minutes afterwards.

<details>
<summary>Setting up by hand instead</summary>

Use this only for a new project, and do not mix it with `go-live`, which would try to create the same tables again.

1. In the **SQL Editor**, run every file in `supabase/migrations` one at a time in name order, then `supabase/seed.sql`.
2. In **Authentication**, turn **off** "Allow new users to sign up". Set the minimum password length to 10, and require letters and digits.
3. In **Authentication → Rate Limits**, set sign-ups and sign-ins to 15 per 5 minutes.
4. In **Authentication → URL Configuration**, set the Site URL to the app's address and add `https://YOUR-APP-ADDRESS/reset-password` as a redirect URL.
5. Run `npx supabase login`, then `npx supabase functions deploy staff --project-ref PROJECT-REF --no-verify-jwt`. The function checks the login itself.

</details>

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
| `npm run check-live` | Security settings of the live Supabase project |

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
scripts/       Going live and checking the live project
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
