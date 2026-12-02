# @librarie/worker

The backend: a Cloudflare Worker (Hono) that sits between the PWA and Airtable.

- Holds every secret (Airtable token, login signing key, staff PIN hashes). The app never sees them.
- Serves the catalog from a KV snapshot, so reading costs zero Airtable calls.
- Applies sales/restocks idempotently, counts Airtable calls against the 1,000/month budget.
- Stores cover photos in R2 (or KV) and looks up ISBN metadata (Open Library, Google Books).

Layout: `src/routes` (HTTP), `src/services` (business rules), `src/airtable` (the only code that
talks to Airtable), `src/isbn` (metadata lookups), `src/middleware`, `src/lib`.

Commands (from the repo root): `npm run dev:worker`, `npm test -w worker`,
`npm run typecheck -w worker`, `npm run hash-pin -w worker -- "Name" 123456 admin`.
Secrets: see `.dev.vars.example`. Deploy: `npx wrangler deploy` (or the GitHub Action).
