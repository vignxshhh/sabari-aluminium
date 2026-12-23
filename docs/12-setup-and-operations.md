# 12. Setup and operations

Exact setup and deployment steps are in the main [README](../README.md); this page covers running the system day to day. Supabase and hosting terms change, so check current limits and prices when setting up.

## Supabase (owner)

1. Create an account and project owned by the business. Choose the Mumbai region if available.
2. Save the database password in a password manager.
3. Apply the migrations in order, then the starting data.
4. In Authentication, turn off public sign-up.
5. Set the site address and allowed password-reset addresses.
6. Create the owner's login, then run the supplied one-time command to make it the first active admin.
7. Copy the project URL and public key into the local `.env` file:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Never copy the service role key into the app.

**Password reset emails:** Supabase's built-in email is intended for testing and has strict limits. Staff password reset needs an email (SMTP) service connected in Supabase.

## Run on a computer

Install Node.js (current LTS), install the dependencies, add `.env`, and start the development server.

## Hosting

The app builds to static files, so any static host works, such as Cloudflare Pages, Netlify or Vercel. Check that the chosen plan allows business use.

1. Connect the GitHub repository. The repository owner may need to approve this.
2. Set the two environment variables.
3. Redirect all page addresses to `index.html`.
4. Add the security headers.
5. Add the live address to Supabase's allowed addresses.
6. Run the live checks in the [test plan](11-test-plan.md).

## Adding staff

1. In the app, open Settings → Staff and press Add staff.
2. Enter their name, email, role and a first password, and tell them in person.
3. They can change it with Change password in the menu.

When someone leaves, deactivate them the same day.

## Backups

- Before daily use, check which backups the chosen Supabase plan includes. Free plans have had no automatic backups and may pause inactive projects, so a paid plan is worth considering once the business depends on the app.
- Download the JSON backup from Settings weekly, and before every update. Keep a copy off the office computer.
- The JSON backup covers business records. It does **not** include logins or uploaded images; keep the original logo, letterhead and signature files.
- Test a restore into a separate project before going live, then about twice a year.

## Updates

1. Take a backup.
2. Run all tests.
3. Run `npm run go-live` again to apply new migrations and update the staff function, then deploy the app.
4. Create and print one test draft.

Migrations are never edited after being applied; changes go in a new one. If a release fails, redeploy the previous version from the host.

## Common problems

- **Cannot log in:** check the account is active and the Supabase project is not paused.
- **Print position is wrong:** use 100% / Actual size, then print the calibration page.
- **Save failed:** keep the page open, check the internet and press Retry.
- **"Changed by someone else":** reload to see the latest version, or save yours as a duplicate.
