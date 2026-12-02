# @librarie/shared

Code used by both the app and the Worker, so the two always agree:

- `types.ts` - domain types (Book, Movement, Snapshot, API responses).
- `schemas.ts` - Valibot schemas that validate every request body.
- `isbn.ts` - ISBN normalization, validation and ISBN-10 to ISBN-13 conversion.
- `stock.ts` - pure stock rules (deltas, status badges).
- `cover.ts` - cover image URL conventions.

There is no build step: the app and the Worker import the TypeScript source directly.
Run `npm test -w shared` to execute the unit tests.
