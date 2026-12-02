# Librăria

A church bookshop manager: a phone-friendly installable web app (PWA), a small Cloudflare Worker
that guards the secrets, and Airtable as the database. Everything runs on free plans.

| Folder               | What it is                                                  |
| -------------------- | ----------------------------------------------------------- |
| `app/`               | The PWA (Svelte 5 + Vite), hosted on GitHub Pages           |
| `worker/`            | The API (Cloudflare Worker + Hono) that talks to Airtable   |
| `shared/`            | Types, validation schemas and ISBN/stock rules used by both |
| `.github/workflows/` | CI checks and automatic deployment                          |

Quick start (Node 22.12+ or the version in `.nvmrc`):

```sh
npm install
npm run check        # lint + type check + tests
npm run dev:worker   # API on http://localhost:8787 (needs worker/.dev.vars)
npm run dev:app      # app on http://localhost:5173 (needs app/.env.local)
```

`FILE_INDEX.md` lists every file with its purpose. Never commit `.dev.vars` or `.env.local`.
