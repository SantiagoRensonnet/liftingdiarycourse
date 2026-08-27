# Data Fetching Standards

## Rule: server components only

All data fetching in this app must be done via **server components**. Do not fetch data in client components (no `useEffect` + fetch, no client-side data-fetching libraries, no route handlers called from the client for data that a server component could load directly).

## Rule: db queries go through `src/data` helpers

Database queries must **always** be performed via helper functions located in the `src/data` directory. Server components must not import the ORM or issue queries directly — they call a helper from `src/data` instead.

- These helper functions must use [Drizzle ORM](https://orm.drizzle.team) to query the database. Do not use raw SQL strings or any other query method.
- Do not duplicate query logic inline in components, API routes, or server actions — add or reuse a helper in `src/data`.

### What this means in practice

- Add a function in `src/data` for each distinct query (e.g. `getWorkoutsForUser`, `getExerciseById`).
- Import and call these helpers from server components only.
- Every helper that returns user-owned data must scope the query to the requesting user (see below).

## Rule: logged-in users can only access their own data

Every `src/data` helper that reads or writes user-owned records must filter/scope by the current authenticated user's ID. Never return or mutate another user's data, and never trust a user ID passed from the client without verifying it matches the authenticated session.

### Why

Centralizing all data fetching in server components and routing every db query through `src/data` helpers keeps queries typed and consistent via Drizzle, prevents database access from leaking into client bundles, and makes it possible to enforce per-user data scoping in one place rather than re-implementing access checks in every component.
