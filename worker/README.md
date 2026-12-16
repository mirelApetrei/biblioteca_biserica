# @librarie/worker

The backend: a Cloudflare Worker (Hono) that sits between the PWA and Airtable.

- Holds every secret (Airtable token, login signing key, mail key). The app never sees them.
- Serves the catalog from a KV snapshot, so reading costs zero Airtable calls.
- Applies sales/restocks idempotently, counts Airtable calls against the 1,000/month budget.
- Runs all changes one after another (`WriteQueue` Durable Object), so several people can save at once.
- Logs people in with codes sent by email (`LoginGate` Durable Object) and checks their role.
- Emails the admin a sales report every two weeks (daily cron, `REPORT_START`).
- Stores cover photos in R2 (or KV) and looks up ISBN metadata (Open Library, Google Books).

Layout: `src/routes` (HTTP), `src/services` (business rules), `src/airtable` (the only code that
talks to Airtable), `src/isbn` (metadata lookups), `src/middleware`, `src/lib`.

Commands (from the repo root): `npm run dev:worker`, `npm test -w worker`,
`npm run typecheck -w worker`.
Secrets: see `.dev.vars.example`. Deploy: `npx wrangler deploy` (or the GitHub Action).
