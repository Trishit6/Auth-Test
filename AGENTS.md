# AGENTS.md

Vite + React 19 + React Router 7 SPA (pnpm) with a Convex backend. Auth is
Clerk: the browser gets a Clerk JWT, Convex validates it, and app-side `users`
rows are keyed by Clerk's `tokenIdentifier`. Frontend deploys to Vercel; the
backend is the Convex deployment selected in `.env.local`.

## Commands

- `pnpm dev` — Vite on :5173. Throws at startup if `VITE_CONVEX_URL` or
  `VITE_CLERK_PUBLISHABLE_KEY` is missing (both live in `.env.local`).
- `pnpm exec convex dev` — keep running while editing `convex/`; pushes
  functions, regenerates `convex/_generated/`, typechecks. `pnpm dev:backend`
  is the same thing. Combine with the frontend:
  `pnpm exec convex dev --start "pnpm dev"`.
- `pnpm typecheck` — `tsc -b` (src + vite config) **and**
  `tsc -p convex/tsconfig.json --noEmit` (backend). `pnpm build` runs both
  before `vite build`.
- `pnpm lint` — oxlint over the repo (React + TS plugins, `.oxlintrc.json`).
- `pnpm codegen` — regenerate `convex/_generated/`. Requires a logged-in Convex
  session with access to the deployment; without it, codegen fails, so types
  must be updated with `convex dev` where access exists.
- `pnpm clerk <command>` — the Clerk CLI (devDependency). There is **no**
  `clerk dev`; the dev servers are `pnpm dev` and `pnpm dev:backend`. Useful:
  `pnpm clerk doctor`, `pnpm clerk env pull`, `pnpm clerk whoami`.
- No test runner or test files exist.

## Auth wiring (easy to get wrong)

- `ConvexProviderWithClerk` fetches tokens with
  `getToken({ template: "convex" })`, so the Clerk app needs a JWT template
  named `convex` whose claims include `"aud": "convex"`. Activating **Configure
  → Convex** in Clerk creates it; without it, Convex rejects valid sessions.
- `convex/auth.config.ts` validates Clerk JWTs using
  `env.CLERK_JWT_ISSUER_DOMAIN`, declared in `convex/convex.config.ts`. That is
  a **Convex deployment** env var:
  `pnpm exec convex env set CLERK_JWT_ISSUER_DOMAIN <frontend-api-url>`.
  It is not a Vite var and does not belong in `.env.local` (Vercel needs only
  `VITE_CONVEX_URL` + `VITE_CLERK_PUBLISHABLE_KEY`).
- `src/main.tsx` order matters: `BrowserRouter` → `Root` (`ClerkProvider`) →
  `ConvexProviderWithClerk` (from `convex/react-clerk`, given Clerk's
  `useAuth`). `Root` passes `routerPush`/`routerReplace` from `useNavigate` so
  Clerk's path routing updates React Router — without it, post-sign-in
  redirects change the URL but not `<Routes>`.
- Gate UI with Convex's `<Authenticated>`, `<Unauthenticated>`, `<AuthLoading>`
  (equivalently `useConvexAuth`), **not** Clerk's `isSignedIn`: only the Convex
  ones guarantee the token has been validated, so authenticated queries won't
  fire early. `@clerk/react` v6 has no `SignedIn`/`SignedOut` exports; it uses
  `<Show when="signed-in">`.
- Server code reads `ctx.auth.getUserIdentity()` (`null` when signed out), not
  `getAuthUserId` — that helper belonged to the removed Convex Auth setup.
- `users.tokenIdentifier` is optional on purpose: rows created by the old
  Convex Auth setup lack it, so a required field would fail schema validation on
  push. New rows always get it via `users.store`.
- `Dashboard` upserts the user row from an effect (StrictMode-safe because the
  mutation upserts by index). If you add authenticated data, follow the same
  `tokenIdentifier` ownership pattern.
- Auth forms are custom (no prebuilt `<SignIn>/<SignUp>`): `src/pages/SignInPage.tsx`
  (email + password, plus the Device Trust email code when enabled), `src/pages/SignUpPage.tsx`
  (email + password, then the email OTP verification), and
  `src/pages/ForgotPasswordPage.tsx` (email → reset code → new password).
  They use the Clerk v6 signal API (`useSignIn`/`useSignUp`) and the
  `resetPasswordEmailCode`, `mfa`, and `verifications` methods. Routes are
  `/login`, `/signup`, and `/forgot-password`.
- `SignOut` passes `{ redirectUrl: "/login" }`; there is no `afterSignOutUrl`
  prop in use.

## Email (Resend)

- `convex/emails.ts` starts with `"use node"`, so it may only export actions
  (queries/mutations live in `users.ts`). It uses the official `resend` SDK.
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are **Convex deployment** env vars,
  set with `pnpm exec convex env set ...`. They are declared optional in
  `convex/convex.config.ts` so a dev deployment works without email.
- The welcome body and subject live in the published Resend template with
  alias `welcome` (variable `NAME`). Its ID is the default in
  `convex/emails.ts`; override it with `RESEND_WELCOME_TEMPLATE_ID`. Pass every
  template variable by its exact name or the send fails.
- `users.store` schedules `internal.emails.sendWelcomeEmail` only when it
  inserts a new row, so existing users never get a retroactive welcome email.
  The action needs a `to` address; rows without `email` are skipped.
- The send is guarded twice: `welcomeEmailSentAt` on the row and the Resend
  idempotency key `welcome-user/<userId>` (24h). Failures are logged and leave
  the flag unset, but `store` only schedules on insert, so retrying means
  deleting the row or invoking the action manually.
- Until a domain is verified, `RESEND_FROM_EMAIL` must stay unset
  (`onboarding@resend.dev`), and Resend only delivers to the account owner's
  address. Do not use the test sender in production.

## Gotchas

- `convex/_generated/` is committed and must not be hand-edited; regenerate via
  `convex dev`. New Convex functions aren't importable from `src/` until then.
- `convex/schema.ts` defines only `users`, with `by_tokenIdentifier`. Clerk and
  old Convex Auth tables live in component storage, not this schema.
- `tsconfig.app.json` is non-strict and includes only `src`; the backend is
  strict via `convex/tsconfig.json`. Run `pnpm typecheck`, not just `tsc -b`.
- `.env.local` is gitignored via `*.local` and holds the live
  `CONVEX_DEPLOYMENT` + URLs. Never commit it or invent credentials; Clerk keys
  must come from the user's dashboard. `.env.example` is the tracked template.
- `vercel.json` rewrites every path to `index.html`; routing is entirely
  client-side.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
