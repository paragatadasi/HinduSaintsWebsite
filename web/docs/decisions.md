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
| Places of a saint | paper map | following a life, globe | `app/saints/[slug]/places/life.tsx` |
| Twelve Forests | folio | lotus wash | `lib/design/pilgrimages.ts` |
| About | photographs | illustrated | `app/about/opening.tsx` |
| Lives intertwined | starry sky | decided together with *Sit with me* | `components/sky/worlds.ts` |
| Sit with me | lotus wash | decided together with *Lives intertwined* | `app/sit/[slug]/worlds.ts` |

A decision that is made moves up in this file. Rejected answers are not kept in the code.

## What the next edition of the study changes

The designers are still working on it (25 December 2026). **Nothing of it is built here**, and nothing should be before
they say that it is finished. This is what it would touch, so that nobody builds further on what is about to change.

| The next edition | Here |
| --- | --- |
| My Journey is switched off until Legal has reviewed the change of the privacy policy | `app/journey/`, `lib/journey.ts`, and every `Save` |
| About stands in the header | `components/frame/sections.ts` |
| The footer carries what the live one has: the company, imprint, privacy policy, cookie settings, contact, Instagram | `components/frame/site-footer.tsx` |
| The Panorama is one landscape that moves from dawn to night, with the Lotus Pond as its day | `app/_home/panorama.tsx` |
| Lives intertwined hangs above open water, and the starry sky is decided | `components/sky/worlds.ts` |
| Both pilgrimages begin inside the picture that was pressed. Three ways of walking are compared | `app/experiences/[slug]/` |

It leaves open: the colour of the header and footer, how Home's collections turn, the places of a saint, *Sit with me*,
About, and the way through the pilgrimages.

## How this site differs from the study

- **It is written from scratch.** The study was one page of scripts for trying ideas. Its measurements, colours and words are
  here, its code is not.
- **Every part of a profile has an address**, so it can be shared and the way back works.
- **All 254 saints have covers**, not a chosen few. Their colours follow the rule the museum's app uses.
- **The footer stands on the line of the header.** In the study they were 36 px apart.
- **Words on covers, prints and dates are larger** than in the study wherever they were below 12 px.
- **Pune is not among the places of Baba's life.** The study showed it there because Hazrat Babajan lived there. On this
  site a place belongs to a saint only if it is part of that life.
- **Nothing filters the wall of saints.** For 168 of 269 no tradition is recorded, so a filter would hide most of them.
  Search finds everybody, also by their other names.

## Technology

- **Next.js 16**, while the live site is on 15. Version 15 receives security fixes until 31 January 2027 only.
- **Files instead of a database.** The design study had no database, and the live one is reached only by its own app. The
  library (`lib/library/`) is the one place that would change.
- **The live site is untouched.** Nothing here is built, tested or deployed together with it.

## Before this can replace the live site

1. An editor reads the drafts and sets each to `published` ([to-review.md](to-review.md)). Without that the live stage shows the archive only.
   Texts of drafts never reach the live stage. Their pictures do: `public/art/` is part of every build, and whoever knows
   a name can open one. Take out what has not been approved.
2. The team answers the open questions above.
3. Somebody decides how editors will work: files as today, or the live site's admin and database behind `lib/library/`.
4. **What the law asks for.** The live footer has the imprint, the privacy policy, cookie settings and a contact form for
   corrections (`/contact`). The study had none of them, so this site has none yet. Its next edition does.
   This site sets no cookies and counts no visits. My Journey keeps its list in the browser until the visit ends, and
   Legal has to agree to that first.
5. Old addresses: `/saints/…`, `/places/…`, `/traditions/…`, `/map` and `/about` are the same here, and `next.config.ts`
   redirects the ones that changed.
6. Pictures of the archive (`/media/…`) are files of the live site, which this site passes on. Before it takes over the
   address, `MEDIA_ORIGIN` has to say where those files are then, or they have to lie in `public/media/`.
7. Hosting: a Node server with `npm run build && npm start`, or a container.
