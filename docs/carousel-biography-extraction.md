# Carousel biography extraction and review

## Storage proposal and implemented scope

Each extraction belongs to one matched Instagram carousel and one canonical saint.
A saint can have many carousels, and each carousel can have several extraction
runs. Each run preserves its original source snapshot, raw extractor output,
structured document, extracting agent/version, and authenticated submitting user.

The structured document contains slide transcriptions, title-slide metadata,
ordered biography sections, images with captions and optional crop coordinates,
and standalone story candidates. Image references point to existing cached
InstagramMediaAsset IDs. Crops use fractional coordinates within the slide.
A crop records the illustration's intended boundary; rendering or generating a
cropped image is a later presentation operation.

Each of the four title-slide fields has its own review history. Biography
sections, image/caption pairs, and story candidates also have independent
decisions. Reviews record the reviewing agent or human, version and instruction
version, authenticated user, decision, full edited value, note, and timestamp.
Extraction and review records are private.

The initial release provides schema, migration, validated import/review services,
and protected JSON endpoints. Content extraction, an admin review interface, and
editorial promotion are subsequent consumers of these endpoints.

## Records and lifecycle

CarouselExtraction is append-only through the import service. A new extraction
run gets a new clientRequestId. Retries reuse the original request ID and payload.
The unique request receipt returns the first successful result. Changing a payload
under that ID produces a conflict.

CarouselExtractionReview appends one component decision per version. Components
start pending at version 0. Review decisions are pending, approved, or rejected.
Approvals record private editorial readiness. Their storage has no public-page
reader or publication operation.

Component keys are metadata:saintName, metadata:dates, metadata:location,
metadata:traditions, section:<id>, image:<id>, and story:<id>. IDs are unique
within their collection in a run. Re-extraction creates a new run with new review
history. Earlier reviews remain tied to their original evidence.

A fresh review version supplies the full edited component when an edit is
desired. Omitting editedValue selects the original extracted component for that
version. Earlier edits remain available in review history. Independent reviews
can therefore revert explicitly to the original by appending a new decision.

The source fingerprint covers the carousel, ordered cached slide metadata, saved
text, post date, and confirmed saint matches. The detail endpoint reports stale
when this evidence changes. New decisions on stale extractions return 409.
A changed saint name or place is compared against current CMS fields at merge
time. Existing saint merges carry extraction links to the surviving saint and
retain the original source snapshot. The changed match makes the old extraction
stale for further review.

## Extraction agent workflow

1. Set an explicit ISO timestamp for the July 29 cutoff, including the intended
   year and timezone. The API uses an exclusive postedAt boundary. Unknown dates
   are excluded. Rows without contentType remain visible as classification
   candidates. Verify that each selected carousel is an individual biography.
2. Enumerate candidates and retain each Instagram item ID and confirmed saint ID.
   Several matches are shown explicitly. Choose the supported person.
3. Fetch the source envelope for that pair. Keep the returned sourceFingerprint.
   Read the existing cached slides in sortOrder. Slide numbers are one-based,
   with number = sortOrder + 1 and slide 1 as the title slide.
4. Save the original extractor output in rawOutput. Record every cached slide in
   document.slides, including unreadable slides with a warning and partial text.
5. Extract the four title fields using rawText and proposedValue. Use null for an
   unavailable proposed value. Preserve uncertain or approximate dates as text.
   Matching to canonical places and traditions occurs during later editorial
   integration.
6. Build ordered sections with their original headings, corresponding body
   Markdown and source evidence. Empty titles are allowed when no heading exists.
   Link each illustration to its source asset and slide. Pair its actual caption
   directly with that image, using null when absent. Set sectionId when supported.
7. Identify anecdotes, parables and narratives that can stand alone. Reference
   their sections and source slides, retain their source-supported wording, give
   the reason they work independently, and record any context still needed.
   Several stories can come from one carousel. The same source sections may
   support more than one candidate.
8. Submit with the extractor name, implementation/model version, and prompt
   version. Reuse a request UUID only when retrying that exact submission.

## Reviewing agent workflow

1. Fetch the extraction detail. Compare the original slide transcriptions and
   source image references with each proposed component.
2. Inspect stale before review. Refetch the source and create a fresh extraction
   when its evidence changed.
3. Review metadata separately from sections, images, and stories. Check caption
   pairing and crop bounds. A biography section can be approved while its story
   candidate is rejected for lacking context.
4. Send complete component edits with the current component version and a new
   request UUID. Identify reviewer.kind as agent and record name, version and
   instructionsVersion. These labels describe the worker. Authorization comes
   from the authenticated account.
5. Inspect every batch result. Successes remain saved if another component fails.
   Retry uncertain submissions with the same UUID. For a 409, fetch the current
   state before constructing a new decision.
6. Retain the selected extraction IDs and approved component versions for the
   later editorial merge. Source overlaps between carousels still need editorial
   deduplication.

## Protected API

All routes live under /api/admin/carousel-extractions, require an active session
with view_instagram_review, return private/no-store responses and are noindexed.
Writes require a same-origin JSON request. Inputs are limited to 2 MiB.
Creating an extraction additionally requires edit_long_form_content.
Saving review decisions requires publish_content. Editor, data-admin and
site-admin accounts currently have those capabilities. An agent uses an existing
authorized account/session. Worker labels grant no additional access.

- GET ?before=<ISO timestamp>&cursor=<optional item ID>&saintId=<optional ID>
  returns up to 50 matched carousel candidates, media/extraction counts, and a
  nextCursor. Biography and unclassified carousels are included.
- GET ?instagramItemId=<ID>&saintId=<ID> returns source, sourceFingerprint and
  current saint identity, dates, places, and traditions for comparison.
- POST accepts the extractionInputSchema from lib/carousel-extraction-domain.ts
  and returns extraction.
- GET ?view=extractions&saintId=<optional ID>&cursor=<optional extraction ID>
  returns run summaries with extraction IDs and nextCursor.
- GET /<extractionId> returns original data, review history, stale and components.
  Each component includes effectiveValue, decision, version and latest review.
- POST /<extractionId>/reviews accepts {"reviews":[...]} with up to 50 review
  requests. Each has clientRequestId, componentKey, expectedVersion, decision,
  reviewer, optional editedValue, and optional note. The response has results
  with a per-request status and saved review or error. Valid batch transport
  returns 200 even when individual results report conflicts.

A source or review conflict returns 409. Invalid structure or unsupported slide
references return 400. Requests without authentication return 401; missing
capabilities return 403.

Review request example

~~~json
{
  "reviews": [
    {
      "clientRequestId": "c1b75981-bc6c-4c56-8480-d8afbc6dbf67",
      "componentKey": "metadata:location",
      "expectedVersion": 0,
      "decision": "approved",
      "reviewer": {
        "kind": "agent",
        "name": "biography-review-agent",
        "version": "model-and-worker-version",
        "instructionsVersion": "biography-review-v1"
      },
      "note": "The title-slide locality is legible."
    }
  ]
}
~~~

## Later website integration

Use approved component versions from a deliberately selected current extraction.
Compare accepted metadata proposals with current canonical saint fields and use
existing reconciliation/editorial workflows for conflicts. Record resulting
editorial target IDs and source component/version IDs when implementing promotion.

Use the existing Biography and EditorialRevision workflow for a composed
biography. Standalone stories need their own editorial publication destination in
the website overhaul. Their current private candidates retain section, slide and
image references for that step. The final composition should account for
overlapping carousels, research context, image rights, and captions.

## Verification

Run npm run dev:check and the focused carousel-extraction-domain tests.
scripts/verify-carousel-extraction-local.ts requires a fresh localhost
carousel_extraction_test_ database, applies migrations, and checks multiple
carousels, idempotent imports, conflicting reviews, independent decisions,
stale evidence, and preservation of canonical fields.
After that fixture setup, scripts/verify-carousel-extraction-http-local.ts checks
an HTTP localhost server configured through CAROUSEL_EXTRACTION_TEST_URL and the
same DATABASE_URL. It verifies authentication, capabilities, same-origin writes,
candidate enumeration, import retries, and independent results in a review batch.

The additive migration is 20261113000000_carousel_extraction. Run it in the
deployment migration phase. The feature adds no environment variables.

## Browser import controls

The protected Instagram queue links to /admin/instagram/extractions. Search by
saint name or alias and select the explicit matched carousel. This specific-item
chooser applies no assumed date cutoff. Load source to obtain the source JSON,
fingerprint and ordered cached-slide links.

Paste or choose an extraction JSON file. The form fills omitted saint ID, item ID,
and source fingerprint. It supplies its own request UUID, replacing an uploaded
request UUID, and retains it for retries. Supplied saint/item IDs must match the selected source.
It checks the complete UTF-8 request size, submits to the existing protected API,
and compares the saved rawOutput and document through a fresh GET. Uncertain
retries retain the same request UUID and payload. The saved ID links to a private
detail page showing the stored output, document and full JSON read-back.

The import controls require the same Instagram review access as the API. Saving
requires long-form editing permission. Existing metadata, version and source
checks remain server-side. The initial controls support extraction submission and
read-back; agent review requests continue through the existing review API.

## Carousel archive import

The protected /admin/instagram/extractions chooser/import and its saved detail
page reuse ReviewWorkflow, ReviewSection, admin-field and admin-form-button.
The integration review locations are the source chooser, loaded source reference,
editable JSON import, validation failure, uncertain retry and verified read-back.
