# Public analytics and diagnostic privacy

The public site uses first-party, aggregate telemetry to understand page usage,
performance, navigation reliability, and technical failures. This supports the
privacy policy purposes of improving services and diagnosing and resolving
technical issues without identifying visitors.

## Data stored by first-party telemetry

- Allowlisted event names.
- Normalized public route paths without queries or fragments.
- UTC day and aggregate count.
- Coarse performance buckets.
- Error channel, value category, and source scope from fixed allowlists.
- Sanitized same-origin `/_next/` bundle paths and fingerprints derived only
  from those sanitized paths.
- Resource type and source scope. External resource URLs are not retained.

## Data not stored by application telemetry

- Error messages, rejection values, or raw stack traces.
- IP addresses, cookies, user agents, referrers, visitor IDs, or session IDs.
- Query strings, search terms, form values, or full external URLs.
- Browser history or cross-site activity.

## Cookies and browser storage

The first-party aggregate counts and diagnostics above remain cookie-free.
The separate BhaktiHub collector is optional. The footer’s Cookie settings
control opens the same choice as the initial notice. A dismissal saved by the
old notice is never consent.

On `https://hindusaints.org`, opting in stores a random visitor ID in
`hindu-saints.bhaktihub.v1` in localStorage. Each public page view sends that
ID, the public path and its canonical URL to `https://bhaktihub.io/t/collect`.
The collector can derive country from the request. This history can reveal
religious interests. It is pseudonymous, separate from the aggregate data,
and the aggregate retention periods below do not apply to it.

The integration uses the collector directly to avoid the global history hooks
and full URLs sent by `px.js`. It uses the public telemetry allowlist and omits
credentials, referrers, queries, fragments, form data and account identity.
No CMS or preview routes qualify. Declining replaces the ID with a refusal,
including across tabs. The preference lasts until changed or cleared.
Withdrawal stops future collection and does not erase existing CRM history.
If storage is unavailable, the site sends no BhaktiHub events.

For authorised editors, Auth.js uses essential authentication cookies to keep
the admin session secure. The protected CMS also uses `localStorage` to preserve
work in progress and `sessionStorage` to remember review-interface state. These
admin-only values are functional and are not used for advertising or visitor
tracking.

## First-party controls and retention

- Confirmed first-party errors, opaque signals, resource failures, and
  suppression notices are separated in the admin dashboard.
- A browser tab reports at most three copies of the same diagnostic per public
  route and emits one suppression notice if the problem continues.
- A tab reports at most twenty distinct diagnostics per public route.
- Browser requests marked as cross-site or same-site are rejected.
- Diagnostic events are deleted after 30 days. Other aggregate telemetry is
  deleted after 366 days.
- No third-party error-reporting service receives these diagnostics.

## Feedback form abuse protection

The feedback form derives a secret-keyed fingerprint from the proxy-forwarded
IP address to enforce a limit of five valid submission attempts in a rolling
ten-minute window. The raw address and fingerprint are not written to the
application database or attached to feedback submissions. Fingerprints remain
only in the running server process and are removed after the rate-limit window,
with cleanup running once per minute. The in-memory limit resets if the server
restarts.

Notes from the new website (`web/`) arrive at `/api/website/feedback`, which
answers only to a key that both servers have. They all come from one server, so
the new website applies the limit of five to its visitors itself, and does not
pass their addresses on. This app only has a ceiling for all of them together,
100 new notes in ten minutes. Its log names the fields of a note it refused, and
never their content. The notes are stored and deleted like all others.

## Counts from the new website

Once the new website answers at the same address, its pages hand in two of the
events above, `page_view` and `client_error`, at `/api/telemetry`. An error is
the kind of it and the place in the site's own scripts, never its message.
`lib/page-view-path.ts` knows the shapes of its addresses, and drops all others.

## Feedback retention

The production web server checks for expired feedback at startup and hourly
thereafter. A submission expires one calendar year after it was received (UTC),
regardless of its review status. Cleanup deletes the full response and its
linked inbox audit events in one transaction. Free-text messages, source links,
and staff notes can all contain personal data. The cleanup applies to existing
and new submissions. Restored databases are checked again when the server
starts. Backup copies expire under the separate backup retention policy.

The site privacy-policy link is configured through `SiteConfig` and currently
defaults to <https://bhaktimarga.org/privacy>. The public renderer maps the
former `/privacy-policy` default to the current policy URL for existing site
configurations.
