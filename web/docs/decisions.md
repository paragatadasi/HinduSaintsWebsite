# Decisions

What the team has settled, what is open, and where a different answer would go. The source is the handoff of the design
study `saints-testing` (December 2026) unless a line says otherwise.

## Settled

- Five ways in: Stories, Saints, Traditions, Maps, Experiences. Search and My Journey beside them. About and the Journal in
  the footer, the Journal also on Home and in Stories.
- Home's collections turn like a wheel. Rows of stories run straight.
- Every saint has the same profile: Life, Connections, Places, Stories, Experiences. A part without content is not there,
  and neither is its link.
- Panorama on Home, paper theatre on Experiences, prints for the Journal.
- *Sit with me* leads straight to that saint.
- My Journey lasts as long as the visit and never leaves the device. No accounts, no tracking.
- The dedication on About is text until the team supplies its own artwork.

## Open

The testing edition had a control for each of these. This site has the default, and one place to change it.

| Question | Today | Other answers | Where |
| --- | --- | --- | --- |
| Header and footer | ivory | dark green | `lib/design/choices.ts` |
| Places of a saint | paper map | following a life, globe | `app/saints/[slug]/places/` |
| Twelve Forests | folio | lotus wash | `app/experiences/[slug]/` |
| About | photographs | illustrated | `app/about/` |
| Lives intertwined | starry sky | decided together with *Sit with me* | `components/sky/` |
| Sit with me | lotus wash | decided together with *Lives intertwined* | `app/sit/[slug]/` |

A decision that is made moves up in this file. Rejected answers are not kept in the code.

## How this site differs from the study

- **It is written from scratch.** The study was one page of scripts for trying ideas. Its measurements, colours and words are
  here, its code is not.
- **Every part of a profile has an address**, so it can be shared and the way back works.
- **All 254 saints have covers**, not a chosen few. Their colours follow the rule the museum's app uses.
- **The footer stands on the line of the header.** In the study they were 36 px apart.
- **Words on covers, prints and dates are larger** than in the study wherever they were below 12 px.

## Technology

- **Next.js 16**, while the live site is on 15. Version 15 receives security fixes until 31 January 2027 only.
- **Files instead of a database.** The design study had no database, and the live one is reached only by its own app. The
  library (`lib/library/`) is the one place that would change.
- **The live site is untouched.** Nothing here is built, tested or deployed together with it.

## Before this can replace the live site

1. An editor reads the drafts and sets each to `published`. Without that the live stage shows the archive only.
2. The team answers the open questions above.
3. Somebody decides how editors will work: files as today, or the live site's admin and database behind `lib/library/`.
4. The live site has a contact form for corrections (`/contact`). The study has none, so this site has none yet.
5. Old addresses: `/saints/…`, `/places/…`, `/traditions/…`, `/map` and `/about` are the same here, and `next.config.ts`
   redirects the ones that changed.
6. Pictures of the archive (`/media/…`) are files of the live site, which this site passes on. Before it takes over the
   address, `MEDIA_ORIGIN` has to say where those files are then, or they have to lie in `public/media/`.
7. Hosting: a Node server with `npm run build && npm start`, or a container.
