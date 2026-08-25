# UI Coding Standards

## Rule: shadcn/ui components only

All UI in this project must be built exclusively from [shadcn/ui](https://ui.shadcn.com) components located in `components/ui`.

**Absolutely no custom components should be created.** Do not write bespoke React components for buttons, inputs, cards, dialogs, dropdowns, tables, forms, navigation, layout primitives, or any other UI element. If a shadcn component exists for the need, use it. If it doesn't yet exist in `components/ui`, add it via the shadcn CLI rather than hand-rolling an equivalent.

### What this means in practice

- Import UI elements from `@/components/ui/*` only.
- To add a missing primitive, run the shadcn CLI (e.g. `npx shadcn@latest add <component>`) to generate it into `components/ui`, then use the generated component as-is.
- Compose pages and features by combining existing shadcn components together, not by writing new component files outside `components/ui`.
- Do not fork, rewrite, or wrap shadcn components with custom styling logic that duplicates functionality shadcn already provides.
- Configuration for this project's shadcn setup lives in `components.json` (style: `base-nova`, base color: `neutral`, icons: `lucide`). Keep new components consistent with this configuration.

### Styling

- Use Tailwind utility classes for layout and spacing when composing shadcn components together.
- Do not introduce custom CSS files, CSS-in-JS, or new design tokens outside of what shadcn/Tailwind already provides in `app/globals.css`.

### Why

Restricting the project to shadcn components keeps the UI visually and behaviorally consistent, avoids duplicated/one-off component logic, and ensures accessibility and interaction patterns are inherited from a single, well-maintained source rather than reimplemented per feature.

## Date formatting

All dates displayed in the UI must be formatted using [date-fns](https://date-fns.org), not native `Date` methods or hand-rolled formatting logic.

Dates must use an ordinal day followed by abbreviated month and full year, e.g.:

- `1st Sep 2025`
- `2nd Aug 2025`
- `3rd Jan 2026`
- `4th Jun 2024`

Use the `do MMM yyyy` format string with date-fns' `format` function:

```ts
import { format } from "date-fns";

format(date, "do MMM yyyy"); // "1st Sep 2025"
```

Do not introduce alternate date formats or additional date-formatting libraries elsewhere in the project.
