# Data integrations status and runbook

This document summarizes the Airtable, Instagram API, CMS import, and review work completed so far. Airtable and Instagram are import/reference sources only; the website database remains the source of truth for public pages.

## Current state

As of June 10, 2026, the local development database has:

- 270 CMS `Saint` records imported from Airtable mirror saints and linked back to their source Airtable rows.
- 337 real Instagram media records imported from the Instagram API into `InstagramItem` for editorial review.
- 270 Airtable `ExternalRecord` links pointing imported CMS saints back to their source Airtable mirror records.
- 273 places, 530 saint-place links, 24 traditions, 52 saint-tradition links, and 237 saint gallery image links created from safe saint fields.

The public saints index and saint detail pages now read published saints from the CMS database through `lib/public-saints.ts`. Sample saint data is no longer the source for `/saints` or `/saints/[slug]`.

The admin saint review workflow now has:

- `/admin` live workflow counts.
- `/admin/saints` status-filtered review queues.
- `/admin/airtable` Airtable sync review controls that create durable
  `AirtableImportJob` records for checking mirrored saint rows, importing
  missing draft saints, and importing the Airtable cleanup graph.
- `/admin/saints/[id]` review detail pages with editable public fields, source context, Instagram-derived claims, images, and publish/review/archive actions.

The admin Instagram review workflow now has:

- `/admin/instagram` status-, format-, and content-type-filtered queues for real imported Instagram posts, reels, and carousel records.
- a `Refresh Queue` admin action that creates a durable ingestion job, imports all
  Instagram posts when the website queue is empty, and otherwise imports only
  new posts from the Instagram API.
- a durable ingestion history panel with progress counts, recent job status,
  and a `Re-fetch incomplete` action for posts missing cached media or
  first-page extraction.
- clickable status counters so editors can view imported, suggested, matched, review, ignored, and legacy published queues.
- rich queue cards with media previews, status/type/date badges, caption previews, Instagram links, and review actions.
- editorial content classification during review with `Biography`, `Theme`, and `Quote` options. Carousels posted before July 29, 2026 default to `Biography`; later imports never overwrite a human-selected classification.
- `/admin/instagram/[id]` detail review pages with a large preview, AI-assisted first-page biodata extraction from imported image data, caption/import metadata, raw API source snapshot, saint match list, manual saint attachment, saint-draft creation, and review/ignore actions.

Public saint pages render matched Instagram items as Instagram-style post cards.
Carousel posts expose a public carousel viewer with thumbnail and keyboard
navigation; the image list comes from reviewed Instagram child media URLs stored
in the preserved API payload.

## Integration boundaries

Airtable is import/reference only. Do not use Airtable as the live website source of truth.

Museum, relic, vitrine, shelf, and other private collection fields must never be mapped into public page contracts. The CMS saint import maps only safe saint fields such as names, dates, places, traditions, biography notes, saint images, and links.

Raw external values are preserved for debugging and review:

- Airtable rows are mirrored in `AirtableMirrorRecord`.
- Generic source links are tracked in `ExternalRecord`.
- Instagram API media payloads are preserved in `ExternalRecord` with `sourceType=instagram` and linked to `InstagramItem`.
- Potential conflicts or duplicate candidates are stored in `ReconciliationIssue`.

## Airtable admin import workflow

The preferred editor workflow for Airtable-to-CMS saint imports is now Source
Data -> Airtable (`/admin/airtable`) -> `Airtable sync review`. The panel operates only against
already mirrored `AirtableMirrorRecord` rows in the website database. It does
not call Airtable from the browser and does not make Airtable the source of
truth.

The same page keeps full erase-and-reingest maintenance in a secondary collapsed
card. Mirror refresh and reset actions require the sensitive-action password;
dry-run and status views require the appropriate Source Data capability.

Available actions:

- `Check Airtable`: dry-runs the safe missing-saint import against mirrored
  Airtable `Saints` rows.
- `Import missing drafts`: creates only CMS saints that do not already have an
  Airtable `ExternalRecord` link and do not collide by slug/name. New saints
  enter as `draft`.
- `Import cleanup graph`: creates imported review records from the new Airtable
  cleanup schema, including saint relationships, place edges, family groups,
  family memberships, duplicate candidates, and museum section assignments.

Each action creates a durable `AirtableImportJob` with recent job history,
timestamps, short status messages, summary counts, and raw summary JSON. Job
summaries must stay editor-actionable: when collisions, unresolved cleanup graph
relationships, self-skipped relationship rows, or failed records are present,
the UI should expose an expansion such as `Review affected records`.

Affected-record detail rows should be concise and should prefer human-readable
names over raw IDs:

- saint import collisions: Airtable record ID/name, existing CMS saint
  name/slug when known, a short reason, and an `/admin/saints/{slug}` link when
  available.
- saint import errors: Airtable record ID/name and a short error message.
- cleanup graph issues: source and related Airtable record IDs/names, the source
  Airtable field, linked CMS saint names/slugs where known, and a short reason
  such as `unmapped_saint`, `unmapped_related_saint`, `self_relationship`, or
  `missing_value`.

Do not add live Airtable links unless the app has a safe authenticated mirror
detail page for those records. Raw source values should remain preserved in the
mirror and job `rawSummary`; public pages must continue to read only reviewed
CMS content.

## Local Airtable import runbook

Airtable is imported in stages. The first stage mirrors raw Airtable rows into the local database; later stages use those mirrored rows to create or update CMS records.

1. Confirm local setup is ready:

```sh
npm install
docker compose -f infra/docker-compose.yml up -d postgres
npm run db:migrate
```

2. Configure Airtable in `.env`:

```env
AIRTABLE_ACCESS_TOKEN="pat..."
AIRTABLE_BASE_ID="app..."
AIRTABLE_TABLES="Saints"
AIRTABLE_VIEW=""
```

Use the Airtable table name `Saints` when you intend to run the CMS saint importer. The CMS importer reads mirrored rows where `tableIdOrName = "Saints"`; using only a table ID for the mirror will not feed that importer.

3. Dry-run the Airtable mirror, then write it:

```sh
npm run import:airtable -- --dry-run
npm run import:airtable
```

`import:airtable` writes by default. Always include `-- --dry-run` first on a new machine, new token, or changed table/view configuration.

4. If you intentionally want a clean Airtable reingest, dry-run the CMS reset,
   then write it:

```sh
npm run reset:airtable-cms
npm run reset:airtable-cms -- --write
```

`reset:airtable-cms` clears Airtable-derived CMS saint rows, related graph and
review artifacts, Airtable saint `ExternalRecord` links, and Airtable import
jobs by default. It leaves `AirtableMirrorRecord` rows intact so the refreshed
mirror remains available for reimport. Use `-- --keep-jobs` if you want to keep
the old Airtable import job history.

5. Dry-run the CMS saint import, then write it:

```sh
npm run import:airtable-saints
npm run import:airtable-saints -- --write
```

`import:airtable-saints` is dry-run by default. Use `-- --write` only after reviewing the dry-run summary. This script shares the safe missing-draft logic used by the admin panel; it should not update existing CMS saints.

6. Dry-run the cleanup graph import, then write it:

```sh
npm run import:airtable-cleanup
npm run import:airtable-cleanup -- --write
```

Public pages show only `published` saints. Imported CMS saints remain reviewable in `/admin/saints` until an editor publishes them.

## Scripts

Mirror Airtable into the local database:

```sh
npm run import:airtable -- --dry-run
npm run import:airtable
```

Find likely duplicate Airtable saints:

```sh
npm run reconcile:airtable
npm run reconcile:airtable -- --write
```

Merge human-approved Airtable duplicate pairs into primary Airtable rows:

```sh
npm run merge:airtable -- --write
```

Import real Instagram media from the Instagram API into the admin review queue:

```sh
npm run ingest:instagram -- --api --dry-run
npm run ingest:instagram -- --api
```

The preferred web workflow is `/admin/instagram` -> `Refresh Queue`. The first
web refresh imports all available Instagram API posts when no `InstagramItem`
records exist. Later refreshes stop when they reach an already-known post and
skip existing records instead of re-importing them.

Production also runs the same refresh path automatically once per day, scheduled
for 7:05 AM Europe/Berlin. GitHub often starts scheduled workflows late, sometimes
by hours. The public GitHub Actions workflow calls the deployed
app's protected `/api/cron/instagram-refresh` endpoint; the endpoint queues the
same ingestion job as the admin `Refresh Queue` button and skips itself if an
Instagram ingestion job is already queued or running.

Instagram queue refresh requires both:

- `INSTAGRAM_ACCESS_TOKEN`, to pull media records from the Instagram API.
- `OPENAI_API_KEY`, to extract first-page biodata before editorial review.

The default API field list includes both `media_type` and `media_product_type`.
Together with the permalink shape, these fields classify carousel albums and
reels explicitly while retaining the original API payload for review.

The scheduled production refresh also requires:

- `INSTAGRAM_REFRESH_CRON_SECRET` as an environment variable on the deployed app.
- Matching GitHub repository secrets named `INSTAGRAM_REFRESH_CRON_SECRET` and
  `HINDU_SAINTS_PRODUCTION_URL`.

Imported media is downloaded into the site media store as `InstagramMediaAsset`
records when API media URLs are available. If a post is missing cached media or
first-page extraction, use `Re-fetch incomplete` on `/admin/instagram` to retry
the API pull, media caching, and extraction for those existing records.

The video of a reel is stored as well, because Instagram's address for it expires
within days. `InstagramItem.videoUrl` points to the site's own MP4 and
`InstagramMediaAsset` holds its still. Instagram leaves the video out when the
music in it is licensed; such a reel is marked `videoWithheld` and is not asked
for again. Reels imported before videos were kept are repaired by
`Re-fetch incomplete`. A video may be up to 150 MB, or `MEDIA_VIDEO_MAX_BYTES`.

The entrance screen plays a reel once an editor has approved it: matched to a
published saint, or, when it is about no single saint, with the status
`published`. A video inside a carousel is shown as its still.

Use `--limit N` or `INSTAGRAM_IMPORT_LIMIT` for a smaller refresh:

```sh
npm run ingest:instagram -- --api --limit 30
```

Backfill child image URLs for existing carousel records whose preserved payloads
only contain a cover image:

```sh
npm run backfill:instagram-carousels -- --dry-run
npm run backfill:instagram-carousels
```

Import Airtable mirror saints into the CMS:

```sh
npm run import:airtable-saints
npm run import:airtable-saints -- --write
```

Import reviewed Airtable cleanup graph fields into the CMS:

```sh
npm run import:airtable-cleanup
npm run import:airtable-cleanup -- --write
```

Most import scripts support a dry-run mode by default or through `--dry-run`. Use dry runs before write runs when changing matching logic.

Reset Airtable-derived CMS data before a clean reingest:

```sh
npm run reset:airtable-cms
npm run reset:airtable-cms -- --write
```

The same reset and import sequence is available from `/admin/airtable` for the
deployed web app. The reset and write actions are protected by the bulk delete
password.

## CMS saint import behavior

`scripts/import-airtable-saints-to-cms.ts` imports Airtable mirror rows where:

- `tableIdOrName` is `Saints`

The importer is idempotent by linking each CMS saint to its Airtable source through an `ExternalRecord` with source type `airtable`. It preserves the Airtable record ID for traceability.

Current safe import behavior for admin and script workflows is intentionally
narrower: create missing saints only, as drafts, and skip any row that already
has an Airtable `ExternalRecord` link or collides with an existing CMS
slug/name. Existing CMS saint edits must not be overwritten by later Airtable
imports.

Name handling:

- `displayName` removes conservative trailing place phrases such as `of Arunachala`.
- `canonicalName` removes leading honorifics where safe.
- the original Airtable `Name` is preserved as a `SaintAlias` with alias type `airtable_name`.

Date handling:

- birth and samadhi dates are stored separately.
- raw values are preserved in `birthDateRaw` and `samadhiDateRaw`.
- parsed parts are stored in `birthYear`, `birthYearEnd`, `birthMonth`,
  `birthDay`, `samadhiYear`, `samadhiYearEnd`, `samadhiMonth`, and `samadhiDay`.
- partial or textual values such as `June 2013` and `Still alive` are preserved with date precision instead of being forced into invalid dates.
- Instagram date claims use this same parser and compare parsed parts before
  creating conflicts, so approximate source values such as `c. 1350` can match
  existing year-only CMS values while preserving the original Instagram text.

Location handling:

- Airtable `Place` values become `Place` records and `SaintPlace` links.
- trailing place phrases removed from names are also preserved as place links.
- uncertain imported places default to `associated`.
- birth and samadhi place types should only be set when the source explicitly supports that classification.
- review/import flows should not add a second `SaintPlace` link for the same
  saint and `Place` when another relationship type already exists.
- Airtable place cleanup now also maintains `Normalized places`, `Place keys`,
  and `Spiritual Region` helper fields in the source base. See
  `docs/airtable-saints-cleanup-workstream.md` for the cleanup rules and generated
  review exports.
- Website import logic should map normalized place labels into `Place` records
  and `PlaceRelationship` edges. Spiritual regions should become
  `placeKind = spiritual_region` nodes connected through the place graph, not a
  permanent saint scalar field.

Relationship, family, duplicate, and museum-section cleanup:

- Airtable `Master(s)`, `Disciples`, `Partner`, and `Incarnation` fields should
  seed `needs_review` `SaintRelationship` rows, preserving Airtable provenance
  and avoiding overwrites of human CMS edits. Existing guru import direction is
  preserved: disciple `fromSaintId` -> guru `toSaintId` with
  `relationshipType = guru`.
- Airtable `Family ID` remains a review/export label. The cleanup importer
  creates private `SaintFamily`/`SaintFamilyMember` review rows from it; family
  truth should still be recomputed or curated from reviewed relationship edges.
- Airtable `Potential duplicate match` creates `DuplicateCandidate` rows, not
  public saint relationships.
- Museum-section fields import only into private `MuseumSection` and
  `SaintMuseumSection` taxonomy tables. They must not expose museum, relic,
  vitrine, shelf, or storage details publicly.
- Airtable `Normalized places` and `Spiritual Region` create place nodes and
  `associated_region` place graph edges. Saint-place links are associated and
  review-first.
- The implemented site-model infrastructure is tracked in
  `docs/airtable-cleanup-site-model-roadmap.md`.

Media handling:

- only `Picture(s) of Saint` is imported into public CMS image structures.
- relic image fields are not imported into public saint records.
- Airtable attachment URLs are preserved as source URLs for now; long-term, production should download and store reviewed assets through the site media system.

## Review and publishing behavior

Imported CMS saints initially enter the CMS as `needs_review`.

Editors can use `/admin/saints` to filter by status and `/admin/saints/[id]` to:

- edit public display name, canonical name, short description, and biography summary.
- inspect aliases, places, traditions, dates, Airtable source linkage, Instagram claims, and images.
- import biography draft text from slides 2+ of matched Instagram carousel posts
  into the biography Markdown editor, with best-effort headings preserved from
  the slide text.
- approve and publish, return to review, or archive a saint.

Public pages query only `status = published`.

Imported Instagram items initially enter the CMS as `needs_review` unless a confident explicit saint-name field exists in the source row. API imports preserve captions and media metadata but do not guess saint matches from captions by default.

Editors can use `/admin/instagram` to filter real Instagram items by status,
format (`Carousel` or `Reel`), and editorial content type (`Biography`, `Theme`,
`Quote`, or `Untagged`). On `/admin/instagram/[id]` they can:

- inspect the media preview, caption, posted date, shortcode, import batch, and raw API payload.
- assign the editorial content type used by the queue filters.
- accept first-page biodata claims for aliases, dates, places, gurus, and traditions while preserving the accepted source value.
- attach a saint and mark the `InstagramItemSaint` link as `matched`.
- create a new `needs_review` saint draft from first-page biodata and attach the Instagram item immediately.
- return an Instagram item to review or ignore it, and ignore individual suggested saint links.

Instagram review is a matching workflow, not a direct publishing workflow.
Accepted Instagram place claims add an `associated` place link only when the
saint does not already have that same `Place` linked under any relationship
type. If a stronger reviewed relationship such as `primary`, `birth`, or
`samadhi` already exists, the claim is considered applied without creating a
duplicate place chip on public profiles.
Public saint pages show Instagram links only when all conditions are true:

- the saint has `status = published`.
- the `InstagramItem` has `status = matched` or legacy `published`.
- the `InstagramItemSaint` link for that saint is `matched` or `published`.

Multiple Instagram posts can be attached to a single saint. Once the saint is
published, all of that saint's matched or published Instagram content is available
through the public saint page adapter. Carousel child images remain supporting
Instagram media; the adapter exposes only public-safe URLs and never the raw API
payload itself.

## Known gaps and next steps

- Build full edit workflows for aliases, places, traditions, biographies, sources, and image review rather than only displaying imported relationships.
- Wire Airtable relationship cleanup fields into the expanded
  `SaintRelationship` admin review UI, preserving existing guru-direction
  semantics.
- Build family graph computation and review workflows on top of `SaintFamily`
  and `SaintFamilyMember` rather than importing Airtable `Family ID` as durable
  truth.
- Add duplicate-candidate review UI backed by `ReconciliationIssue` or a
  `DuplicateCandidate`.
- Add private museum-section assignment review workflows.
- Add caption-assisted saint suggestion logic for API-imported Instagram items, with conservative review-first behavior.
- Download or rehost reviewed Airtable image attachments so public pages do not depend on expiring Airtable URLs.
- Add reconciliation UI for open duplicate/conflict issues.
- Add role-aware publishing permissions once real user roles are populated from authenticated users.
- Add tests around the public saint adapter and review server actions.
