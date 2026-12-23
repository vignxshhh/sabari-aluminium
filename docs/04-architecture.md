# 4. Architecture

## Summary

```
Browser (React app, static files)
  ├─ screens and forms
  ├─ calculation module ── instant totals
  ├─ PDF module ────────── preview, download, print, share
  └─ data layer
        │ HTTPS, user's login token
        ▼
Supabase
  ├─ Auth ──────── logins and password reset
  ├─ PostgreSQL ── data, security policies, save functions
  └─ Storage ───── logo, letterhead, signature, product images
```

There is no separate application server. The database enforces permissions and rechecks totals, so changing the browser code cannot bypass them.

## Technology

- **App:** React, TypeScript, Vite, React Router
- **Styling:** Tailwind CSS, Radix UI, Lucide icons, Inter (bundled)
- **Forms:** React state checked with Zod
- **Data:** Supabase client with TanStack Query
- **Arithmetic:** Decimal.js
- **PDF:** jsPDF with a small layout file, `src/pdf/flow.ts`
- **Charts:** small bar charts drawn with plain HTML, no library (D-18)
- **Tests:** Vitest, and PGlite (PostgreSQL running inside the tests, so Docker is not needed)

Stable, compatible versions are chosen at setup and fixed by the lockfile. New dependencies need a clear reason.

## Folder structure

```
src/
  app/            routes, login guard, layout
  components/     shared components; ui/ holds shadcn/ui
  features/
    auth/
    dashboard/
    quotations/   list, view, builder/
    customers/
    products/
    templates/
    settings/
  pdf/            quotation document, calibration page, fonts
  domain/         calculations, measurements, currency, amount in words,
                  descriptions, validation schemas, types
  lib/            Supabase client, dates, CSV, draft recovery
supabase/
  migrations/     tables, policies, functions
  seed.sql        company, categories, starting products and template
tests/
  fixtures/       calculation cases shared by app and database tests
  db/             migration, permission and save tests
docs/
```

Rules:

- `domain/` is plain TypeScript with no React or Supabase, so it is easy to test.
- Each feature has one `api.ts`; screens never call Supabase directly.
- Money and measurement arithmetic happens only in `domain/` and the database save function.
- Tests for `domain/` sit beside the code they cover.

## How a quotation is saved

1. The form creates a permanent ID when it opens.
2. Totals update in the browser as the user types.
3. A recovery copy is written to browser storage shortly after changes.
4. Save checks the form, then sends the quotation in one `save_quotation` call.
5. The database checks permission and version, saves any new customer, recalculates totals, assigns a number if needed, keeps a revision if required, and stores everything in one transaction.
6. On success the recovery copy is cleared. On failure the form and recovery copy remain.

Because the ID is fixed in step 1, retrying the same save cannot create a duplicate.

## State

- **Saved data:** TanStack Query
- **Form being edited:** React state, with a recovery copy in the browser
- **List filters:** the page address, so Back and refresh work
- **Logged-in user:** one small React context

No other state library is needed.

## Errors

- Problems with a field appear beside it, with a summary at the top.
- Network or server failures show a plain message and Retry, and keep the entered data.
- If someone else has saved the same quotation, the user is told and can reload or save theirs as a duplicate.
- If the browser and database totals differ, the save is refused rather than storing a doubtful price.
- An error screen catches unexpected faults and offers to recover the draft.

## Performance

- Pages load on demand. The PDF library loads only when first needed.
- Lists are filtered and paginated by the database.
- Only the edited row and affected totals re-render, keeping about 100 rows responsive.
