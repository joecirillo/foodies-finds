# Foodies Finds

Mobile-first recipe webapp built with Next.js App Router, React, TypeScript, Tailwind CSS,
and shadcn components. The sibling `recipe-api` repository runs the Hono/Drizzle backend
on Cloudflare Workers, using Supabase Postgres through Hyperdrive and R2 for images.

## Local development

Use Node.js 24 (`nvm use`) and pnpm 10.33.2, pinned in `package.json`.
With Corepack installed, run `corepack enable` so `pnpm` uses that version.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Start `recipe-api` separately following its README, then open <http://localhost:3000>.
The example targets the local Worker at <http://localhost:8787>. Set `API_KEY` to the
same value as the backend's `USER_API_KEY`. Both variables are server-only; never
prefix the API key with `NEXT_PUBLIC_` or commit `.env.local`.

| Variable                        | Purpose                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `API_URL`                       | Backend base URL, without a trailing slash                                       |
| `API_KEY`                       | Backend user API key, sent as `X-Api-Key`                                        |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL, used for Google sign-in                                    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (publishable) key; public by design, safe in the browser           |
| `VERCEL_PROJECT_PRODUCTION_URL` | Optional Vercel-provided hostname used for metadata; otherwise localhost is used |

## Sign-in

Visitors sign in with Google through Supabase Auth. `src/proxy.ts` refreshes the session
cookie on each request. After Google redirects back, `/auth/callback` exchanges the code for a
session and calls the backend's `PUT /users/me` with the user's access token, so the backend
has a `users` row for them. If that call fails, the user stays signed in and sees a notice.
Without the two `NEXT_PUBLIC_SUPABASE_*` variables, browsing still works but sign-in doesn't.

Writes need a signed-in user. Server-side write helpers forward the user's access token as
`Authorization: Bearer <token>`; reads stay anonymous so cached responses are shared. Adding a
recipe and editing one redirect signed-out visitors to `/sign-in`. Only a recipe's owner or an
admin sees its Edit button and edit form.

In the Supabase dashboard, enable the Google provider and add each site's
`<origin>/auth/callback**` (for example `http://localhost:3000/auth/callback**` and
`https://foodiesfinds.com/auth/callback**`) to
**Authentication → URL Configuration → Redirect URLs**. Keep the trailing `**`: the app adds
`?next=…` to the callback URL, and Supabase matches the whole URL including the query string.

The browser uses Next.js actions and API routes for backend requests. Image uploads
use a backend-generated presigned URL for a direct PUT to R2; the recipe stores the
returned image key. See `AGENTS.md` for the shared API conventions.

## Commands and checks

```bash
pnpm dev           # development server
pnpm lint
pnpm format:check
pnpm test          # one-shot Vitest + React Testing Library
pnpm typecheck     # generate Next.js types, then tsc --noEmit
pnpm build         # production build
pnpm start         # serve a completed production build
```

Use `pnpm test:watch` while developing and `pnpm exec prettier --write <files>` to
format changed files. Pull requests and pushes to `main` run lint, formatting,
tests, and type checks in GitHub Actions. These checks do not require production
credentials. Production builds use Google Fonts and may require network access;
pages that fetch recipe data also depend on backend configuration.

## Coding agents

`AGENTS.md` contains the shared instructions for Codex and Claude Code. `CLAUDE.md`
imports it. Preserve the generated Next.js guidance and consult the bundled docs in
`node_modules/next/dist/docs/` when changing framework code.

shadcn MCP is configured in `.mcp.json` for Claude Code and `.codex/config.toml` for
Codex. Trust the project in Codex to load its project-scoped configuration; the MCP
server's first launch may require npm network access.

The existing Claude GitHub bot reviews PRs automatically and responds to `@claude`
mentions in issues and PR comments. Local Codex support does not change those workflows.

## Deployment

The frontend is configured for Vercel. Supply server-side `API_URL` and `API_KEY`
in the deployment environment; keep local development pointed at the local Worker.
