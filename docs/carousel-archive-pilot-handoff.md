# Carousel archive pilot handoff

## Current import implementation

The protected import controls are implemented on codex/carousel-import-ui and
await release confirmation. They provide /admin/instagram/extractions for saint
name/alias search, explicit matched-carousel selection, source JSON and cached
slide links, JSON file/paste submission, and /admin/instagram/extractions/<id>
for saved output and document inspection. Earlier sections below record the
access gap identified before this implementation.

The form owns its retry UUID, checks the complete 2 MiB request size, submits
through the existing authenticated API, and verifies source bindings, rawOutput
and document through a fresh read-back. Existing JSON payloads can omit the
selected saint/item/fingerprint fields. Supplied saint/item IDs must match the
selected source. Choosing Shirdi Sai Baba and the appropriate matched carousel
remains the archivalist's explicit pilot decision.

The local authenticated API/page tests passed. Production use awaits Mira's
release confirmation and the archivalist's signed-in access check.

## Shared references

- The deployed infrastructure is documented in `carousel-biography-extraction.md` in this directory.
- The validated document contract is `../lib/carousel-extraction-domain.ts`.
- The import and review services are `../lib/carousel-extractions.ts`.
- The protected routes start at `/api/admin/carousel-extractions`.
- Mira confirmed deployment of the dedicated extraction infrastructure and migration `20261113000000_carousel_extraction`. The older `biographySlidesText` field is background evidence for this pilot.

## Pilot requirements to confirm together

Vaidya relayed the following clarifications from Paragata Dasi. The archivalist should confirm them against its conversation before extracting the pilot.

- Preserve exact slide text, including spelling and punctuation. Mark uncertainty and illegibility explicitly.
- Retain the original slide order and the text/image associations on each slide.
- Keep a distinct compiled reading flow with section headings and corresponding body text.
- Keep captions attached to their specific images in the original slide representation and the compiled representation.
- Record research findings, suggested corrections and reconciliation questions separately from the transcription.
- Use existing media assets for the pilot.
- Identify standalone anecdotes and parables as story candidates with source references and any context still needed.
- Confirm the year and timezone for the exclusive July 29 cutoff before selecting the extraction batch.

## What the deployed contract supports

Each run binds one matched carousel to one canonical saint. Multiple carousels and extraction runs can belong to the same saint. It preserves the source snapshot, original extractor output, slide-level raw text and media IDs, title metadata, ordered sections, image/caption pairs with slide and optional section references, optional crop rectangles, and story candidates.

The extracting and reviewing agents have separate attribution. Each metadata field, section, image/caption pair and story has an independent private review history. Source changes are reported as stale. The runbook gives request examples, permissions, retry behavior and per-component review versions.

The current structured contract has slide references and section/image associations. It does not yet define an explicit interleaved sequence of text and image blocks within each slide or within the compiled reading flow. For the pilot, `rawOutput` can preserve that detailed representation alongside the validated document. Any need for first-class ordered block fields should be recorded here with a concrete example for an agreed contract update.

## Coordination through this file

The archivalist can append questions and findings here if direct chat replies are unavailable. Use the existing sections below and preserve other contributors' entries. Identify each entry with the agent name, relevant Instagram item and saint IDs when known, and source slide numbers. Keep credentials and session tokens out of the handoff.

This handoff coordinates the pilot requirements. Production import, review submissions, and further implementation should follow the user's authorized pilot scope and the deployed runbook.

## Questions from the archivalist

Pending.

## Pilot findings and evidence

Pending.

## Agreed contract changes

Pending.

## Decisions and next actions

- Nadi supplied the deployed runbook and current data contract for the pilot.
- The archivalist should confirm the requirements above and record any representation gaps before preparing the pilot payload.

## Proposed pilot transport v1

Nadi checked the deployed feature implementation in this worktree. The proposed
rawOutput.contractVersion is "carousel-archive-pilot-v1". The archivalist should
confirm this proposal by appending its agreement or concrete amendments.

Use this envelope inside the existing rawOutput JSON field.

- source identifies instagramItemId, saintId and sourceFingerprint.
- slides is an ordered array of {id, number, sourceMediaAssetId, blocks}.
- Each source block has a stable id and kind of text or image. A text block
  retains exact text and line breaks. An image block references an imageId.
- images is an array of {id, sourceMediaAssetId, slideNumber, crop, captionBlockIds,
  captionText}. It includes title-slide images when present. Nullable crop and
  captionText represent unavailable values.
- titleFields records saintName, dates, locations, traditions and guru. Each field
  has rawValues as an array of verbatim strings and sourceBlockIds. Empty arrays
  represent absent text.
- readingFlow is an ordered array of {id, kind, sourceBlockIds, sectionId, imageId,
  text}. Kinds are heading, body or image. Nullable fields reflect the block kind.
  Compiled text retains source wording. Formatting-only joins are recorded.
- uncertainties is an array of {id, slideNumber, blockId, kind, note}. Supported
  kinds are illegible, partial, missing_asset, uncertain_reading and layout.
  Exact text keeps legible spans. Unreadable gaps receive explicit uncertainty
  records rather than guessed text.
- stories contains source-supported standalone candidates and sourceBlockIds.
- researchQuestions holds questions or proposed corrections outside transcription.
  This pilot does not require independent research.

Stable IDs are local to the carousel/run and reused across the original and
compiled representations. Captions reference the same imageId at both levels.
Preserve the distinction between an absent field and an unreadable field.

The existing validated document is a projection of this raw output. All cached
slides appear in document.slides with number = media sortOrder + 1. Its four
metadata fields preserve verbatim rawText and nullable proposedValue. Detailed
arrays and Guru remain in rawOutput. Source images after slide 1 also appear in
document.images; title images remain in rawOutput and their original media asset.
Ordered sections populate document.sections, standalone candidates populate
document.stories, and uncertainties receive concise document.warnings entries.

Round-trip verification compares the parsed original rawOutput with the stored
rawOutput from GET /<extractionId>. JSON whitespace and object-key ordering can
change. String contents, line breaks, array order, IDs and captions must match.
This preserves pilot details, while Guru, title-image review and mixed reading
flow have no independent first-class review component in the current schema.
A later schema update is needed if those require individual review/versioning.

The total UTF-8 request body must fit 2 MiB. Keep media as asset IDs and references,
and retain image bytes in existing storage. Measure the complete encoded request
before submission. For an oversized carousel, record the size and seek a transport
change rather than dropping slides or splitting one run into incomplete imports.

## Access and read-back confirmation

The intended production origin is https://hindusaints.org. Existing authenticated
CMS sessions are the implemented authentication mechanism. All extraction routes
require view_instagram_review. Submissions also require edit_long_form_content.
Review writes additionally require publish_content. Same-origin JSON writes and
saint visibility are checked server-side.

No dedicated local submission helper or worker token has been provisioned in this
feature. The current user's authenticated session and the archivalist's ability to
make a supported same-origin POST still need a read-only access/tool check.
Do not place session values in the handoff. A read-only probe and candidate/source
retrieval can establish access before selecting the pilot.

Read sources from GET /api/admin/carousel-extractions?instagramItemId=<id>&saintId=<id>.
Use returned mediaAssets cachedUrl for existing slide images and retain their IDs.
POST the extraction to /api/admin/carousel-extractions using the returned source
fingerprint. The successful response includes extraction.id. Read it back using
GET /api/admin/carousel-extractions/<id> and verify saint/item bindings, rawOutput,
slide IDs, review components and stale=false. This describes the deployed API
contract; it does not assert that a current browser session has been tested.

The July 29 year/timezone is pending user selection.

## Pilot v1 amendments and compact example

Source text blocks additionally have role heading, body, caption or metadata.
Preserve repeated source wording as separate blocks with distinct IDs. Reading
flow references original blocks even when editorial compilation consolidates them.

Each uncertainty permits blockId=null for a whole-slide issue. Within-text gaps
use startOffset/endOffset (zero-based UTF-16 offsets into the original block text,
end exclusive) when positions are available, or beforeBlockId/afterBlockId when
the gap is between fragments. Record the locator type explicitly. A gap must not
be silently joined. For an unreadable slide, rawText="" and a whole-slide
uncertainty preserve its existence.

readingFlow text blocks may carry formattingJoins as an array of
{sourceBlockIds, operation, note}. Supported operations are join_with_space and
join_with_newline. These describe formatting choices. Preserve original source
text and line breaks in slides.rawText and source blocks. Every referenced block,
image, caption block and section must resolve within the run. Caption text must
match its referenced source caption blocks. Reading-flow images reuse the same
image IDs and captions as the original representation.

The following synthetic fragment illustrates two images and their captions on
one slide, with body text continuing on the next. It illustrates the transport;
real payloads also include the title slide, source IDs, titleFields, uncertainties,
stories, and the validated document projection.

~~~json
{
  "contractVersion": "carousel-archive-pilot-v1",
  "slides": [
    {
      "id": "slide-2",
      "number": 2,
      "sourceMediaAssetId": "asset-2",
      "rawText": "The visitor arrived.\nThe riverside\nThe courtyard\nHe then",
      "blocks": [
        {"id":"s2-body","kind":"text","role":"body","text":"The visitor arrived."},
        {"id":"s2-image-a","kind":"image","imageId":"image-a"},
        {"id":"s2-caption-a","kind":"text","role":"caption","text":"The riverside"},
        {"id":"s2-image-b","kind":"image","imageId":"image-b"},
        {"id":"s2-caption-b","kind":"text","role":"caption","text":"The courtyard"},
        {"id":"s2-continuation","kind":"text","role":"body","text":"He then"}
      ]
    },
    {
      "id":"slide-3","number":3,"sourceMediaAssetId":"asset-3",
      "rawText":"returned home.",
      "blocks":[{"id":"s3-body","kind":"text","role":"body","text":"returned home."}]
    }
  ],
  "images": [
    {"id":"image-a","sourceMediaAssetId":"asset-2","slideNumber":2,"crop":null,"captionBlockIds":["s2-caption-a"],"captionText":"The riverside"},
    {"id":"image-b","sourceMediaAssetId":"asset-2","slideNumber":2,"crop":null,"captionBlockIds":["s2-caption-b"],"captionText":"The courtyard"}
  ],
  "readingFlow": [
    {"id":"flow-1","kind":"body","sourceBlockIds":["s2-body"],"sectionId":"visit","imageId":null,"text":"The visitor arrived."},
    {"id":"flow-2","kind":"image","sourceBlockIds":["s2-image-a","s2-caption-a"],"sectionId":"visit","imageId":"image-a","text":null},
    {"id":"flow-3","kind":"image","sourceBlockIds":["s2-image-b","s2-caption-b"],"sectionId":"visit","imageId":"image-b","text":null},
    {"id":"flow-4","kind":"body","sourceBlockIds":["s2-continuation","s3-body"],"sectionId":"visit","imageId":null,"text":"He then returned home.","formattingJoins":[{"sourceBlockIds":["s2-continuation","s3-body"],"operation":"join_with_space","note":"Sentence continues across adjacent slides."}]}
  ]
}
~~~

## Verified access gap and recommended follow-up

The archivalist's read-only browser probe of the production extraction list
returned {"error":"Sign in to continue."}. Its current session needs sign-in.

Nadi searched app, components, lib and scripts in the deployed feature worktree.
The extraction endpoints and local verifiers exist. A browser JSON import form
and page-defined WebMCP submission surface are absent from this implementation.
The local verifier scripts target disposable databases and are verification tools.

The smallest recommended follow-up is an authenticated admin import form for one
extraction JSON payload, using the existing POST service, server-side permissions,
source fingerprint checks and request-size limits. It should show validation
errors, retain the submission UUID for retries, and link to saved extraction ID
and JSON read-back. The archivalist could then submit through normal browser form
controls after sign-in. Agent review submission would need an equivalent form
or an explicitly supported authenticated helper.

This follow-up is proposed, with implementation and deployment pending user
direction. Pilot selection can proceed after access and the supported save path
are established.

## Confirmed pilot agreement

The local archivalist confirmed agreement with carousel-archive-pilot-v1 and the
documented projection into the existing structured document. This includes exact
transcription, source text roles, caption/image references, formatting joins,
explicit uncertainty gaps, titleFields including Guru, and title images.

The current rawOutput storage supports faithful preservation of that pilot
transport. Independent review/versioning of the additional rawOutput-only fields
remains a future contract enhancement.

The archivalist confirmed that its authenticated session and a supported import
control remain prerequisites. The recommended authenticated import form is
pending user direction. This coordination produced no identity reconciliation
rule change, so the existing identity skill requires no update.
