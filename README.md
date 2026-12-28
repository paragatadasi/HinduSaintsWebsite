# Hindu Saints Website

A devotional, searchable, source-backed archive for the `@hindu_saints` project. The MVP is a Dockerized Next.js App Router application with PostgreSQL, Prisma, and a narrow custom admin CMS for saints, biographies, traditions, Instagram mapping, and reconciliation.

## New computer setup

1. Install Node.js LTS from <https://nodejs.org/>.
2. Install Docker Desktop from <https://www.docker.com/products/docker-desktop/>.
3. Restart your terminal after installing both.
4. Copy `.env.example` to `.env` and update secrets.
5. Install packages:

```powershell
npm install
```

6. Start PostgreSQL with Docker:

```powershell
docker compose -f infra/docker-compose.yml up -d postgres
```

7. Generate Prisma and run migrations:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

8. Start the development server:

```powershell
npm run dev
```

Then open <http://localhost:3000>.

Local `npm run dev` runs `scripts/prepare-dev.mjs` and then starts Next with
Turbopack. The script starts the Docker Postgres service only if the database
is not already listening, applies migrations only if the database is missing
some, and regenerates the Prisma client only if the schema changed. This keeps
the database aligned when new checked-in migrations are pulled or created by
another agent, without a slow start every time. Use `npm run db:migrate`
only when intentionally creating a new migration from a Prisma schema change.

This project uses Prisma ORM 7. Prisma configuration lives in
`prisma.config.ts`, including the datasource URL, migrations path, and seed
command. The generated Prisma client is emitted to `lib/generated/prisma` and
is intentionally gitignored; application code imports from
`@/lib/generated/prisma/client`, while `lib/db.ts` creates the client with the
PostgreSQL driver adapter.

On Windows, Prisma may fail to regenerate the query engine with `EPERM` if a
hidden Next/Node process is still holding the Prisma DLL. Use the reset command
to stop local dev processes on ports 3000-3003 and any Node process launched
from this workspace before starting Next again:

```powershell
npm run dev:reset
```

If you only need to start the local database, run:

```powershell
npm run db:start
```

For a local production build on Windows, use the local build wrapper. It stops
the same local dev processes first, then runs the normal deployment-safe build:

```powershell
npm run build:local
```

## Local admin sign-in

The admin CMS at `/admin` supports Google OAuth and passwordless email links through Auth.js/NextAuth. Both methods require the signed-in email to belong to an active user created under **Users & Access**. `ADMIN_EMAIL_ALLOWLIST` is retained only for bootstrapping the first Site Admin.

### Passwordless email links

Email links work with Yahoo, Outlook/Hotmail, Gmail, and private-domain addresses. Create a Resend API key, verify the sending domain, and set:

```env
AUTH_RESEND_KEY="..."
AUTH_EMAIL_FROM="Hindu Saints <admin@example.com>"
```

The sender must use a domain verified in Resend. Sign-in links are single-use, expire after 15 minutes, and are limited to three requests per approved address in a 15-minute window. The app shows the same confirmation screen for unknown, inactive, and rate-limited addresses.

### Google OAuth

For local development, create a Google OAuth web client and add:

- Authorized JavaScript origin: `http://localhost:3000`
- Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`

Then set these values in `.env`:

```env
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
ADMIN_EMAIL_ALLOWLIST="admin@example.com,editor@example.com"
```

Auth.js-style names `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` are also accepted by the app, but `.env.example` uses the `GOOGLE_*` names.

Restart `npm run dev` after changing these variables. If Google shows `Missing required parameter: client_id`, the running server does not have a Google client ID loaded. If the admin page disables the Google button and says sign-in needs a client ID and secret, fill in the Google OAuth values and restart the dev server.

## Important routes

- `/` public home
- `/about` public about page
- `/saints` public saints index
- `/saints/[slug]` public saint pages
- `/traditions` public traditions index
- `/map` public map of India and place index
- `/places/[slug]` public place detail pages
- `/admin` protected CMS dashboard
- `/media/[...key]` public delivery for uploaded media assets
- `/admin/instagram` reconciliation queue
- `/api/kiosk/content` public, published-only content for the entrance screen

## Local image hosting

Local media uploads are stored on disk under `MEDIA_UPLOAD_ROOT`, which defaults to `./uploads`. Uploaded image metadata is recorded in the `MediaAsset` table, while public reads are served through `/media/[...key]`.

The admin CMS has no standalone media library. Editors upload and manage images in the homepage, saint, tradition, and other domain-specific workflows where those images are used.

Supported local upload formats are JPEG, PNG, WebP, and GIF. The default upload size limit is 5 MB through `MEDIA_UPLOAD_MAX_BYTES`.

For local-only development without OAuth configured, set `MEDIA_UPLOADS_REQUIRE_AUTH="false"` in `.env`. Keep it enabled anywhere the site is reachable by other users.

Saint review pages can upload local images or select imported Instagram post images as crop sources. Approved crops create `MediaAsset` records and can be attached as primary images, gallery images, or both. Gallery attachments use `SaintGalleryImage.publicVisible` so editors can hide images from public pages while keeping them in the saint review staging area; staged images can be restored or deleted after confirmation.

## Codex Cloud

See `docs/codex-cloud.md` for the hosted Codex environment setup script, environment variables, and verification command.

## Data integrations

See `docs/data-integrations.md` for the current Airtable mirror, Instagram API
ingest, CMS saint import, public rendering, and admin review workflow status.

Existing Instagram carousel records can refresh their child image URLs with:

```powershell
npm run backfill:instagram-carousels
```

Quick local Airtable import sequence:

```sh
npm run import:airtable -- --dry-run
npm run import:airtable
npm run import:airtable-saints
npm run import:airtable-saints -- --write
```

Requires `AIRTABLE_ACCESS_TOKEN`, `AIRTABLE_BASE_ID`, and
`AIRTABLE_TABLES="Saints"`.

See `docs/map-and-places.md` for the public Map page, Places detail routes,
geocoding fallback, timeline filter, and place data workflow.

## Museum curator experience

See [the curator workflow and implementation ledger](docs/museum-data-integration.md)
for SPN/Vrindavan architecture, delivered phases, status and inventory semantics,
verification, release notes and remaining work. Shared UI principles are in
[the design system](docs/design-system.md); access and mutation boundaries are in
[the museum security contract](docs/museum-admin-security.md).

## Entrance screen

The Android app for the touch screen at the museum's entrance is in `kiosk`. See
[its guide](kiosk/README.md) for building, installing and running it, and
[its design notes](kiosk/DESIGN.md).

The public pages of hindusaints.org come from `web`, since 28 December 2026. It is an application of its own, with its own
packages and no database. See [its guide](web/README.md). The application in this folder keeps the CMS, its files and
data, and stands beside it at the same address ([deployment](docs/deployment.md), "Beside the new website").

## Development checks

Use the lightweight checker during ordinary frontend and TypeScript work:

```powershell
npm run dev:check
```

It type checks with the native TypeScript compiler (`typescript-native`), which
`npm run build` also runs before building. `typescript` 5.9 stays installed for
Next itself and for editors.

Large JSON files in `data/` get a generated, gitignored `<name>.d.json.ts` that
describes their shape. Without it TypeScript infers types from tens of megabytes
of JSON and runs out of memory on small machines. `npm run dev`, `dev:check`,
`typecheck` and `build` keep these files current; after editing data by hand,
run any of them.

When a database migration already exists and needs to be applied without
creating a new migration, run:

```powershell
npm run db:deploy
```

Use `npm run codex:verify` only when you need the production-build gate, such as dependency/setup changes, large route/rendering changes, pre-deployment handoff, or suspected build-only failures.

`npm run build` runs the web build only. Use `npm run db:generate` or
`npm run codex:verify` when the Prisma client needs to be regenerated before a
build; migrations and seeds belong in explicit database/deployment steps, not
the web build.

## Project principles

- Public pages only show published content.
- Museum and relic fields must never be public.
- Airtable is import/reference only.
- Volunteers edit content through the custom CMS, not source code.
- Long biographies are Markdown, rendered safely.
