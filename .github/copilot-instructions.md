# Copilot Instructions

## Project commands

- `pnpm dev` starts Vite at `http://localhost:5173`.
- `pnpm dev:backend` or `pnpm exec convex dev` starts the Convex watcher/typecheck.
- `pnpm exec convex dev --start "pnpm dev"` starts the backend and frontend together.
- `pnpm typecheck` runs both the app/Vite TypeScript build and strict Convex backend typecheck.
- `pnpm build` runs typechecks, then creates the Vite production bundle.
- `pnpm lint` runs oxlint across the repository.
- `pnpm codegen` regenerates committed `convex/_generated/` files; normally use `pnpm exec convex dev` for this instead.
- There is currently no test runner or test file suite. Do not invent a test command; for a new test runner, add the package and scripts intentionally.

## Architecture

- This is a Vite + React 19 + React Router 7 SPA with a Convex TypeScript backend.
- `src/main.tsx` mounts the provider order: `BrowserRouter` -> Clerk `Root` -> `ConvexProviderWithClerk`.
- `src/Root.tsx` wires Clerk navigation through React Router and passes Clerk's `useAuth` to Convex, which is required for Convex queries to receive a validated Clerk JWT.
- `src/App.tsx` owns route-level auth gating. Use Convex `<Authenticated>`, `<Unauthenticated>`, and `<AuthLoading>`; do not gate authenticated Convex queries with Clerk's `isSignedIn`.
- `src/pages/` contains the custom Clerk sign-in, sign-up/email verification, MFA, and forgot-password flows.
- `convex/users.ts` owns app-side user synchronization; `convex/schema.ts` is the users-table schema.
- `convex/emails.ts` is a Node action that sends the welcome email through Resend.
- Frontend deployment uses Vercel; backend deployment uses the selected Convex deployment.

## Authentication conventions

- Clerk owns identity and credentials. Convex validates the Clerk JWT through `convex/auth.config.ts`.
- The Convex provider requests Clerk's `convex` JWT template. A Clerk instance must have the Convex integration/template configured; it should include `"aud": "convex"`.
- `ctx.auth.getUserIdentity()` is the server-side source of identity. `identity.tokenIdentifier` is the stable app-side key for `users.by_tokenIdentifier`.
- `users.store` derives ownership and profile fields server-side and is idempotent under StrictMode. The dashboard calls it from an effect.
- Keep `/login/*`, `/signup/*`, and `/forgot-password/*` route wildcards when path routing is used, because Clerk subpaths such as MFA and SSO must not fall through to the catch-all.
- Custom Clerk flows use `useSignIn` and `useSignUp` from `@clerk/react`, with `signIn.finalize()` / `signUp.finalize()` for completed sessions.
- OTP resends are Clerk verification actions, not Resend sends. Resend is used by the Convex welcome-email action.

## Convex conventions

- Before editing `convex/`, read `convex/_generated/ai/guidelines.md` and `convex/schema.ts`.
- Register Convex functions in object form with `args` and `returns` validators.
- Import function implementations from `./_generated/server` and public/private references from `./_generated/api`; never hand-edit `convex/_generated/`.
- Use internal functions for server-only actions and mutations. Use indexed reads with `.withIndex()` rather than `.filter()` or unbounded `.collect()`.
- Mutations may not perform external I/O. Resend/API work belongs in `convex/emails.ts` actions; persistence is done through `ctx.runMutation(...)`.
- Add environment variables to `convex/convex.config.ts` and read typed `env` values from `./_generated/server`.
- `CLERK_JWT_ISSUER_DOMAIN`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `RESEND_WELCOME_TEMPLATE_ID` are Convex deployment variables, not Vite variables.

## Resend

- Welcome mail is triggered only when `users.store` inserts a new row.
- `convex/emails.ts` skips sending if `RESEND_API_KEY` is unset or if the user has no email.
- Keep `welcomeEmailSentAt` and the `welcome-user/<userId>` idempotency key behavior intact.
- `RESEND_FROM_EMAIL` should remain unset for `onboarding@resend.dev` testing; use a verified sending domain in production.
