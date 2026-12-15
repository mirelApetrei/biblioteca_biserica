# PhilaBooks

A church bookshop manager: a phone-friendly installable web app (PWA), a small Cloudflare Worker
that guards the secrets, and Airtable as the database. Everything runs on free plans.

| Folder               | What it is                                                  |
| -------------------- | ----------------------------------------------------------- |
| `app/`               | The PWA (Svelte 5 + Vite), hosted on GitHub Pages           |
| `worker/`            | The API (Cloudflare Worker + Hono) that talks to Airtable   |
| `mailer/`            | Google Apps Script that emails login codes and reports      |
| `shared/`            | Types, validation schemas and ISBN/stock rules used by both |
| `.github/workflows/` | CI checks and automatic deployment                          |

People log in with their email and a 6-digit code. Roles come from the Airtable table `Users`:
`Admin` (everything), `Bibliotecar` (reads and sells), `Doar citire` (reads only). Every two weeks
the admin gets an email with what was sold, what ran out and what is left.

Quick start (Node 22.12+ or the version in `.nvmrc`):

```sh
npm install
npm run check        # lint + type check + tests
npm run dev:worker   # API on http://localhost:8787 (needs worker/.dev.vars)
npm run dev:app      # app on http://localhost:5173 (needs app/.env.local)
```

`FILE_INDEX.md` lists every file with its purpose. Never commit `.dev.vars` or `.env.local`.
