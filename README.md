# Invoice Builder Frontend

Invoice Builder Frontend is a professional single-page application for managing clients, account details, and
invoice-related settings in one place. Built with React, TypeScript, and Vite, it delivers a clean authenticated
experience with protected routes, API-driven data, and a polished UI.

## At a Glance

This project is the frontend for an invoice management platform. It is designed for small businesses, freelancers, and
internal finance tools that need a simple way to organize customer records and generate invoices.

Authenticated users can:

- create an account with business and billing defaults
- manage client records (search, create, edit, archive)
- generate PDF invoices, preview them in the app and download them
- filter invoices by client and month (filters are kept in the URL, so they survive reloads and can be shared)
- update profile, sender and banking information, and change their password

## Tech Stack

| Concern          | Choice                                                        |
| ---------------- | ------------------------------------------------------------- |
| Framework        | React 19 + TypeScript (strict)                                |
| Build            | Vite (per-route code splitting)                               |
| Routing          | React Router 7 (data router, lazy routes, error boundaries)   |
| Server state     | TanStack Query 5 + Axios                                      |
| Forms/validation | React Hook Form + Zod (same rules as the backend DTOs)        |
| UI               | Tailwind CSS 4, shadcn/ui (Radix), Sonner, Lucide             |
| Tests            | Vitest + Testing Library + MSW; Playwright for full-stack E2E |
| Hosting          | Azure Static Web Apps (`staticwebapp.config.json`), or Vercel |

## Getting Started

Prerequisites: Node.js 22.18+ and the backend (`invoice-builder-backend`) running locally.

```bash
npm install
cp .env.example .env    # set VITE_API_URL to your backend, e.g. http://localhost:3000
npm run dev
```

### Environment variables

| Variable            | Required | Purpose                                                                                                      |
| ------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL`      | yes      | Backend base URL. The build fails without it; it is also allowed in the CSP `connect-src`.                   |
| `PDF_FRAME_ORIGINS` | no       | Build-time only. Origins allowed to be shown in the PDF preview frame. Defaults to Cloudinary's API and CDN. |

## Scripts

```bash
npm run dev            # development server
npm run build          # typecheck + production build
npm run preview        # serve the production build
npm run lint           # ESLint
npm run format         # Prettier (format:check in CI)
npm run typecheck      # tsc for the app, Node config and E2E tests
npm test               # unit and component tests (Vitest)
npm run test:watch     # ... in watch mode
npm run test:coverage  # ... with coverage
npm run test:e2e       # full-stack end-to-end tests (Playwright, needs Docker)
```

## Project Structure

Code is grouped by feature; each feature owns its API hooks, schemas, components and pages.

```text
src/
├── app/                  # composition root
│   ├── App.tsx, providers.tsx, router.tsx
│   ├── layouts/          # AppLayout (navbar + outlet)
│   └── routes/           # route guards, error page, 404
├── features/
│   ├── auth/             # session context, login/register pages, auth API, password rules
│   ├── clients/          # client list/search, create/edit dialog, archive
│   ├── invoices/         # dashboard, invoice form, filters, PDF preview/download links
│   └── profile/          # profile page, change password
├── components/
│   ├── common/           # page loader, query error, pagination, password requirements
│   ├── forms/            # accessible form fields (label, error, hint wiring)
│   ├── layout/           # navbar
│   └── ui/               # shadcn/ui primitives (generated; not edited by hand)
├── hooks/                # generic hooks (debounce, idempotency key)
├── lib/                  # api client, session store, query client, errors, formatting
├── config/               # validated environment
├── types/                # API contract types
└── test/                 # test setup, MSW server, fixtures, render helpers
e2e/                      # Playwright config, specs and local stack (backend, Postgres, fake Cloudinary)
```

## How It Works

### Authentication and sessions

- The session (access token, refresh token, user) lives in a small external store (`lib/session.ts`) that React reads
  through `useSyncExternalStore`. It is kept in sync across browser tabs.
- One Axios instance (`lib/api-client.ts`) attaches the access token. On a `401` it renews the token **once** — even when
  many requests fail at the same time or other tabs are open (single-flight + Web Locks) — then retries the request.
  The backend rotates refresh tokens, so concurrent refreshes would sign the user out.
- If the refresh token is rejected, the session ends: cached data is cleared and the user is sent to the login page,
  then back to the page they wanted after signing in. Network errors and 5xx responses do not end the session.
- Signing out (or switching accounts) clears the whole query cache, so no data leaks between accounts.

### Data fetching

- TanStack Query hooks live next to each feature (`features/*/api.ts`) with query-key factories for precise invalidation.
- Lists keep the previous page visible while the next loads; skeletons only show on the first load.
- Errors: background refetch failures and mutation failures show a toast once (globally); forms show field and
  inline errors instead. Client errors (4xx) are not retried.

### Invoices and PDFs

- Creating an invoice or client sends an `Idempotency-Key`. A retry after a timeout or lost connection reuses the key,
  so the backend never creates duplicates; a changed form gets a new key.
- PDF links from the API are signed and expire after an hour. The app checks the expiry before preview/download and
  fetches fresh links when needed.

## Testing

- **Unit and component tests** (`*.test.ts(x)` next to the code): Vitest + Testing Library, with the API mocked at the
  network level by MSW. They cover the token refresh logic, forms and validation, idempotent retries, filters in the
  URL, PDF link renewal, session handling and safe rendering of user-provided URLs.
- **End-to-end tests** (`e2e/`): run the production build against the real backend, PostgreSQL in Docker and a fake
  Cloudinary (`e2e/support/fake-cloudinary.mjs`), with 20-second access tokens so token refresh is exercised. They
  fail on any console error, including Content-Security-Policy violations.

    ```bash
    (cd ../invoice-builder-backend && npm ci && npm run build)   # or set BACKEND_DIR
    npx playwright install chromium                              # once
    npm run test:e2e
    ```

    Ports used: 4173 (app), 3999 (API), 9998 (fake Cloudinary), 55432 (Postgres). The database container is removed
    afterwards (`E2E_KEEP_DB=1` keeps it).

## Security

- **Content-Security-Policy** is injected into `index.html` at build time (`vite.config.ts`): scripts only from the
  app's origin, API calls only to `VITE_API_URL`, frames only from the PDF origins. This limits the damage of any
  XSS, which matters because tokens are kept in `localStorage`.
- **Hosting headers** (`staticwebapp.config.json`, `vercel.json`): `frame-ancestors 'none'`/`X-Frame-Options`,
  `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS; hashed assets are cached for a year, `index.html` is not.
- User-provided website URLs are only rendered as links when they are `http(s)`.

## Deployment

The GitHub workflow runs lint, format check, typecheck, unit tests and a build on every push and pull request, and
deploys to Azure Static Web Apps only when they pass. `VITE_API_URL` comes from the repository secrets; the backend
must list the site's origin in `CORS_ORIGINS`.
