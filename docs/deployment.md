# Deployment

## Local Docker

Copy `.env.example` to `.env`, then start PostgreSQL:

```powershell
docker compose -f infra/docker-compose.yml up -d postgres
```

Alternatively, start just the development Postgres container with:

```powershell
bash scripts/start-dev-postgres.sh
```

Run migrations and seeds:

```powershell
npm run db:migrate
npm run db:seed
```

## Full stack

```powershell
docker compose -f infra/docker-compose.yml up -d --build
```

For a local Windows production build outside Docker, use the wrapper that stops
workspace dev processes before running the normal build:

```powershell
npm run build:local
```

## Production deployment

Production deployment details are intentionally not stored in this public app repository.
Do not add Strato host details, Caddy production routing, production Compose files,
SSH keys, private deploy scripts, backup destinations, or real environment values
here.

Private production deployment details live in the local BMIT engineering checkout:

```text
../bmit-eng/deploy/hindu-saints/prod.md
```

That private deploy area owns the Strato runbook, production Compose file,
deploy scripts, backup scripts, and production GitHub Actions workflow. This
public repo may keep generic app requirements only, such as the `Dockerfile`,
health endpoint, Prisma migrations, and local-development Docker setup.

Production releases are made by moving the public `deploy` branch. The public
workflow delegates to `scripts/deploy/dispatch-production-deploy.sh`, which
creates a GitHub Deployment record for the pushed commit and dispatches the
private `bmit-eng` workflow. The private workflow performs the Strato deploy and
writes the final deployment status back to this repository.

## Feedback from the new website

The new website (`web/`) has a feedback form but no inbox of its own. It hands
every note to this app, where editors read it at `/admin/feedback` like all
others. The address for that is `POST /api/website/feedback`. It answers nobody
until both sides have the same key, so the steps can be done one after the other:

1. Make a key of at least 24 characters, for example with `openssl rand -hex 32`.
   Keep it only in the private environment settings of the two servers.
2. Give it to this app as `FEEDBACK_INBOX_KEY`, and deploy the app. There is no
   migration.
3. Build and start the new website with `FEEDBACK_URL`, the full address of
   `/api/website/feedback` on this app, and `FEEDBACK_KEY`, the same key. The
   build needs `FEEDBACK_URL` too: without it the new website offers no form, and
   *Contact us* leads to the form of hindusaints.org. A preview build never sends
   anything here.
4. Send one note from the new website. The reference it thanks with is the end of
   the note's submission ID in the inbox. Resolve and archive the note afterwards.

If this app gets another address when the new website takes over the domain,
`FEEDBACK_URL` has to follow it. An address inside the server's own network works
as well. Changing the key or the address needs a restart, not a new build.
`PUBLIC_SITE_URL` stays the address of the public site: *View public page* in the
inbox opens the page there. Until the new website has that address, the page of
a story does not exist there yet.

A note that does not arrive is never thanked for. The new website then logs the
status of the answer:

| Status | Meaning |
| --- | --- |
| 404 | The key is missing or different on one side, or the address is wrong |
| 400 | This app does not understand the note. Its own log names the fields |
| 429 | More than 100 new notes in ten minutes |
| 503 | The database did not answer |

## Backups

The local Compose backup service runs `scripts/backup-db.sh` once per day and
stores SQL dumps in `backups/`, with 14-day retention. This does not establish
that production uses the same schedule or destination. Production backups must
be located and checked using the private engineering runbook mentioned above.

Before cleanup, identify the newest successful production dump and confirm its
database and timestamp. A fresh pre-cleanup dump preserves the current state;
a pre-import dump is useful for comparison but restoring it wholesale would
also roll back later editorial work. Check backup job logs and the actual file,
then test a restore into a separate disposable database. Verify the restored
schema and representative saints/import records before treating it as recoverable.
Never test recovery by overwriting the live database. Back up local uploads too
if media is stored on disk.

The local plain-SQL restore command is:

```powershell
docker compose -f infra/docker-compose.yml exec -T postgres psql "$env:DATABASE_URL" < backups\saints-YYYYMMDD-HHMMSS.sql
```

If local media storage is used, back up the uploads volume as well.

## Production media storage

Production can serve uploaded and imported images directly from Amazon S3,
Cloudflare R2, or another S3-compatible object store. Configure the
`MEDIA_STORAGE_BACKEND`, `MEDIA_PUBLIC_BASE_URL`, and `MEDIA_S3_*` environment
variables documented in `.env.example`. The bucket or custom media domain must
allow public reads through `MEDIA_PUBLIC_BASE_URL`; write credentials remain
server-only.

New uploads generate responsive WebP variants and store their URLs in the
database. Existing filesystem media can be migrated in two stages:

```powershell
npm run media:migrate-object-storage -- --limit=25
npm run media:migrate-object-storage -- --apply
```

The first command is a dry run. Back up the database and uploads volume before
running the apply command in production. Keep the filesystem backup until the
site has been verified against the object-storage URLs.

Public pages advertise a five-minute shared-cache lifetime with one day of
stale-while-revalidate through `Cache-Control`, `CDN-Cache-Control`, and
`Surrogate-Control`. Configure the production CDN to respect the header it
supports, preserve Next.js response variation headers, and include the full
query string in the cache key.
