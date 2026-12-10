# Auth Test

Login app built with Vite, React, TypeScript (pnpm) and a Convex backend.
Authentication is handled by [Clerk](https://clerk.com); Convex validates the
Clerk-issued JWT and stores an app-side user row.

## Setup (one-time, needs your interaction)

1. Create a Clerk application and choose the sign-in methods you want. In the
   Clerk dashboard open **Configure → Convex** and activate the integration.
   That creates the JWT template named `convex` (claims include
   `"aud": "convex"`), which `ConvexProviderWithClerk` requests. Copy the
   Frontend API URL (`https://verb-noun-00.clerk.accounts.dev`) and the
   publishable key.
2. Log in and provision the Convex dev deployment (opens a browser):
   ```sh
   pnpm exec convex login
   pnpm exec convex dev
   ```
   On first run pick a project; this pushes `convex/`, generates
   `convex/_generated/`, and writes `VITE_CONVEX_URL` into `.env.local`.
3. Tell the Convex deployment which Clerk instance to trust:
   ```sh
   pnpm exec convex env set CLERK_JWT_ISSUER_DOMAIN https://verb-noun-00.clerk.accounts.dev
   ```
4. Add the publishable key to `.env.local` (see `.env.example`):
   ```
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```
5. Push the auth config and regenerate types:
   ```sh
   pnpm exec convex dev --once
   ```

## Run

```sh
pnpm dev                                # frontend at http://localhost:5173
pnpm exec convex dev                    # backend watch + typecheck
# or both in one process:
pnpm exec convex dev --start "pnpm dev"
```

## Email (Resend)

New sign-ups get a welcome email. `users.store` schedules a Convex Node action
(`convex/emails.ts`) after inserting the row, so a mail failure never blocks
sign-in. The row stores `welcomeEmailSentAt` and the send uses the idempotency
key `welcome-user/<userId>`, so it is sent at most once.

1. Create a [Resend](https://resend.com) account, then log the CLI in from your
   terminal (this is the step that needs you):
   ```sh
   npx resend-cli@latest login
   ```
2. For production, add and verify a sending domain (a subdomain such as
   `mail.example.com` keeps app mail separate). For a quick test you can skip
   this and use `onboarding@resend.dev`, which only delivers to the Resend
   account owner's address.
3. Create a **sending-only** key restricted to that domain at
   [resend.com/api-keys](https://resend.com/api-keys), then store it on the
   Convex deployment (not in `.env.local`):
   ```sh
   pnpm exec convex env set RESEND_API_KEY re_...
   pnpm exec convex env set RESEND_FROM_EMAIL "Auth Test <hello@mail.example.com>"
   ```
   Leave `RESEND_FROM_EMAIL` unset to fall back to
   `Auth Test <onboarding@resend.dev>`.
4. Sign in with a new account (or delete its `users` row and sign in again) to
   trigger the welcome email.

The welcome email is a published Resend template with alias `welcome`
(variable: `NAME`), so the copy can be edited in the Resend dashboard without
a deploy. `convex/emails.ts` uses the template ID baked in as a default; set
`RESEND_WELCOME_TEMPLATE_ID` on the Convex deployment to point at a different
template.

## Routes

- `/login` - sign-in form (email + password; on a new device an email code is
  requested for Device Trust)
- `/signup` - sign-up form (email + password, then an email OTP verification
  step; "Resend code" can be clicked to send another code)
- `/forgot-password` - reset flow (email → reset code → new password)
- `/` - dashboard, only visible when signed in

## Layout

- `convex/auth.config.ts` — validates Clerk JWTs (`CLERK_JWT_ISSUER_DOMAIN`)
- `convex/convex.config.ts` — declares that env var for typed `env`
- `convex/schema.ts` / `convex/users.ts` — `users` rows keyed by Clerk
  `tokenIdentifier`; `store` upserts on sign-in, `viewer` reads the current row
- `convex/emails.ts` — Node action that sends the welcome email with Resend
- `src/main.tsx` — `BrowserRouter` + `Root`
- `src/Root.tsx` — `ClerkProvider` + `ConvexProviderWithClerk` (wired to React
  Router so Clerk's path routing updates `<Routes>`)
- `src/App.tsx` — routes guarded with Convex's auth-aware components
- `src/routes/Dashboard.tsx` — syncs the Clerk profile into Convex

## Deploy

- Backend: `pnpm exec convex deploy` (set `CLERK_JWT_ISSUER_DOMAIN` on the
  production deployment first, with the production Clerk instance's URL).
- Frontend (Vercel): `pnpm build`, with `VITE_CONVEX_URL` pointing at the
  production deployment and `VITE_CLERK_PUBLISHABLE_KEY=pk_live_...`.
- `vercel.json` rewrites all paths to `index.html` for client-side routing.

## Notes

- Accounts created under the previous Convex Auth (username/password) setup do
  not carry over to Clerk; sign up again.
- Legacy `users` rows without a `tokenIdentifier` are ignored and can be
  deleted from the Convex dashboard.
