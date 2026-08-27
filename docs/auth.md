# Auth Coding Standards

## Rule: Clerk is the only auth provider

All authentication and session management in this app is handled by [Clerk](https://clerk.com) via `@clerk/nextjs`. Do not introduce another auth library, hand-rolled session/JWT logic, or a custom user/password table — Clerk is the single source of truth for who the current user is.

## Rule: route protection happens via `proxy.ts` and `auth.protect()`

- `proxy.ts` wraps the app in `clerkMiddleware()`. Do not remove it or replace it with custom middleware, and keep its `matcher` covering all app routes and API/tRPC routes.
- Individual protected pages/routes must additionally call `auth.protect()` from `@clerk/nextjs/server` at the top of the server component or route handler (see `app/dashboard/page.tsx`). Do not gate access with client-side checks (e.g. redirecting from a `useEffect` based on `useUser()`) — protection must happen on the server before any data is fetched.

```ts
import { auth } from "@clerk/nextjs/server";

export default async function ProtectedPage() {
  const { userId } = await auth.protect();
  // ...
}
```

### What this means in practice

- New pages/routes that require a signed-in user must call `auth.protect()` (or `auth()` + an explicit redirect, only if `auth.protect()` genuinely doesn't fit) as the first line of server logic.
- Never trust a `userId` read from the client (query params, form fields, cookies you parse yourself). Always derive the current user from `auth()`/`auth.protect()`/`currentUser()` on the server.
- Pair this with the `src/data` helper rule in `docs/data-fetching.md`: every `src/data` helper scopes queries to the `userId` returned by Clerk, and that `userId` must come from the server-side auth call, not be passed in from a component prop that originated on the client.

## Rule: use Clerk's built-in components and hooks, don't build custom auth UI

- Sign-in and sign-up pages live at `app/sign-in/[[...sign-in]]` and `app/sign-up/[[...sign-up]]` and must use Clerk's `<SignIn />` / `<SignUp />` components, not hand-built forms.
- Header/nav auth state must use Clerk's `<Show when="signed-in">` / `<Show when="signed-out">`, `<SignInButton />`, `<SignUpButton />`, and `<UserButton />` components (see `app/layout.tsx`) rather than custom conditionals built on top of raw session state.
- `<ClerkProvider>` must wrap the app inside `<body>` in `app/layout.tsx`. Do not move it, remove it, or add a second provider elsewhere.

## Rule: server vs. client imports

- Server components, route handlers, and `src/data` helpers must import auth utilities from `@clerk/nextjs/server` (`auth`, `auth.protect`, `currentUser`).
- Client components must import from `@clerk/nextjs` (`useUser`, `useAuth`, `<SignInButton>`, etc.).
- Never import `@clerk/nextjs/server` into a client component, and never use the secret key (`CLERK_SECRET_KEY`) outside server-only code.

## Rule: environment variables

- Required env vars are `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, plus the `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` (and their fallback redirect equivalents) already set in `.env`.
- Never hardcode keys in source, never log `CLERK_SECRET_KEY`, and never expose it to the client — only `NEXT_PUBLIC_*` Clerk variables may be referenced from client code.

### Why

Centralizing on Clerk's middleware, server helpers, and prebuilt components means session verification, redirects, and UI states are handled by a single well-tested library instead of being reimplemented per route. Enforcing server-side `auth.protect()` (rather than client-side redirects) ensures protected data is never fetched before a user is verified, and keeping the client/server import split strict prevents secrets or server-only auth logic from leaking into the browser bundle.
