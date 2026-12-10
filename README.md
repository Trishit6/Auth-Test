# Auth Test

Login/register app built with Vite, React, TypeScript (pnpm) and a Convex
backend using [Convex Auth](https://docs.convex.dev/auth/convex-auth)
(username + password).

## Setup (one-time, needs your interaction)

The Convex CLI has to log you in and provision a dev deployment; it opens a
browser and prompts, so run it yourself in a terminal:

```sh
pnpm exec convex login
pnpm exec convex dev
```

On first run `convex dev` will ask to create a project (pick `create a new
project`), push `convex/` to the deployment, generate `convex/_generated/`,
and write the deployment URL into `.env.local` as `VITE_CONVEX_URL`.

## Run

```sh
pnpm dev        # frontend at http://localhost:5173
pnpm exec convex dev   # keep running in a second terminal while developing
```

## Routes

- `/signup` — create an account (username + password)
- `/login` — sign in
- `/` — dashboard, only visible when signed in; shows username and sign out

## Layout

- `convex/auth.ts` — wires the auth core + username/password method
- `convex/users.ts` — internal `createUser` mutation for new accounts
- `convex/currentUser.ts` — `loggedInUser` query used by the dashboard
- `src/routes/` — LogIn, SignUp, Dashboard pages
- `src/main.tsx` — Convex + auth providers and router
