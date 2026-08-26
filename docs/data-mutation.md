# Data Mutation Standards

## Rule: mutations go through `src/data` helpers

All database mutations (create, update, delete) must be performed via helper functions located in the `src/data` directory.

- These helper functions must use [Drizzle ORM](https://orm.drizzle.team) to perform the mutation. Do not use raw SQL strings or any other query method.
- Nothing outside `src/data` may import the ORM or issue a mutating query directly — server actions call a helper from `src/data` instead.
- Do not duplicate mutation logic inline in components, route handlers, or server actions — add or reuse a helper in `src/data`.
- Every helper that mutates user-owned data must scope the mutation to the requesting user (never trust a user ID passed as an argument without verifying it matches the authenticated session).

## Rule: mutations are triggered via server actions in colocated `actions.ts` files

All data mutations must be triggered via [Next.js server actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations), defined in a file named `actions.ts` colocated with the route/component that uses them (e.g. `app/dashboard/actions.ts`).

- Do not define server actions inline in component files.
- Do not call `src/data` mutation helpers from anywhere except a server action.

## Rule: server action arguments must be validated with Zod

Every server action must validate its arguments with a [Zod](https://zod.dev) schema before passing them to a `src/data` helper. Never trust arguments passed into a server action, even if they're typed — types are compile-time only and don't protect against a malicious or malformed client call.

```ts
"use server";

import { z } from "zod";
import { updateWorkoutName } from "@/src/data/workouts";

const updateWorkoutSchema = z.object({
  workoutId: z.string().uuid(),
  name: z.string().min(1).max(100),
});

export async function updateWorkout(input: z.infer<typeof updateWorkoutSchema>) {
  const { workoutId, name } = updateWorkoutSchema.parse(input);
  return updateWorkoutName(workoutId, name);
}
```

### Rule: keep Zod schemas simple

Use plain, straightforward Zod validators (e.g. `z.string().max(100)`, `z.coerce.date()`) — do not reach for `.preprocess()`, custom `.transform()` chains, or other complex Zod constructs. If a mutation genuinely seems to need more advanced validation than a schema like this can express, ask before adding it.

### Why

Routing every mutation through `src/data` keeps mutations typed and consistent via Drizzle and makes it possible to enforce per-user scoping in one place. Requiring mutations to go through colocated server actions keeps the client/server boundary explicit and mutation triggers easy to locate. Validating every argument with Zod ensures server actions never trust data from the client, even when TypeScript types claim it's already correct.
