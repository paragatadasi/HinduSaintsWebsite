# Decisions

What the team has settled, what is open, and where a different answer would go. The source is the handoff of the design
study `saints-testing` (December 2026) unless a line says otherwise.

## Settled

- Five ways in: Stories, Saints, Traditions, Maps, Experiences. Search beside them. About and the Journal in the footer, the
  Journal also on Home and in Stories.
- Home's collections turn like a wheel. Rows of stories run straight.
- Every saint has the same profile: Life, Connections, Places, Stories, Experiences. A part without content is not there,
  and neither is its link.
- Panorama on Home, paper theatre on Experiences, prints for the Journal.
- *Sit with me* leads straight to that saint.
- No accounts, no tracking.
- The dedication on About is text until the team supplies its own artwork.

## For the launch

Decided by the team on 25 December 2026.

- **Profiles and connections** are approved and published.
- **Twenty stories**, picked from the posts because they need next to no editing. The other drafts wait.
- **One collection for each theme week.** More can follow later.
- **My Journey is off** until Legal has agreed to it: `choices.journey` in `lib/design/choices.ts`. Nothing is stored in the
  browser meanwhile.
- **Imprint and privacy policy** are the live site's (`lib/site.ts`). Cookie settings and the contact form are with the
  designer.
- **Editors keep the live site's admin.** How the two come together is decided after the launch.
- **Pictures of the archive** come from the live site. Rights and credits are settled after the launch.
- **Prints of places and traditions** keep their designs. Larger versions, and prints for those without one, are painted in
  the same manner.
- A person without a portrait gets a traditional painting or print, about 800 px wide and with its origin.
- **Portraits that had been questioned stay,** 18 of them, because words, several people or an artist's hand are in the
  picture. So do the sandals of Sri Padmanabhacharya Ji Phalhari, the only picture there is.

Decided by the team on 26 December 2026.

- **The poster of a story names its saint,** never the place: the first of the story's `saints`.
- **Home mixes the stories by colour,** so that two neighbours never have the same one. The `ground` of a story is the tag for
  its main colour, and `lib/design/assortment.ts` puts them in order.
- **Posters of stories and collections** have one strong colour, one large thing and the title in the picture. Where a good
  photograph, drawing or old print of the saint exists, it is that one, cut out and printed in one ink. A face is never
  generated. The colours are about as strong as the red sun ([design-system.md](design-system.md), "Posters").
- **Stories, places and traditions stand in the order of the alphabet.** The, A and An do not count.
- **The text of a collection is an overview,** about one paragraph. What the carousels of its week tell stands in it as
  essays, or as stories where they tell stories. *Navaratri* keeps its chapters, one for each night.
- **The page of a place or a tradition begins with the place or the tradition itself,** and then tells of its saints.
- **Reels are stories to watch.** The first ones are those since 30 July 2026.
- **Lives intertwined opens with all lives at once,** as faces for the circles and stars for everybody else. Six saints who
  stand for the largest circles are in focus. A profile offers only the circles this saint belongs to, and none if there
  are none. While fewer than five circles are published, one life stands in the middle from the start, as before.

## Open

The testing edition had a control for each of these. This site has the default, and one place to change it.

| Question | Today | Other answers | Where |
| --- | --- | --- | --- |
| Header and footer | ivory | dark green | `lib/design/choices.ts` |
| Places of a saint | paper map | following a life, globe | `app/saints/[slug]/places/life.tsx` |
| Twelve Forests | folio | lotus wash | `lib/design/pilgrimages.ts` |
| About | photographs | illustrated | `app/about/opening.tsx` |
| Lives intertwined | starry sky | decided together with *Sit with me* | `components/sky/worlds.ts` |
| Sit with me | lotus wash | decided together with *Lives intertwined* | `lib/design/sitting.ts` |

A decision that is made moves up in this file. Rejected answers are not kept in the code.

## What the next edition of the study changes

The designers are still working on it (25 December 2026). **Nothing of it is built here**, and nothing should be before
they say that it is finished. This is what it would touch, so that nobody builds further on what is about to change.

| The next edition | Here |
| --- | --- |
| About stands in the header | `components/frame/sections.ts` |
| The footer also carries cookie settings, contact and Instagram | `components/frame/site-footer.tsx` |
| The Panorama is one landscape that moves from dawn to night, with the Lotus Pond as its day | `app/_home/panorama.tsx` |
| Lives intertwined hangs above open water, and the starry sky is decided | `components/sky/worlds.ts` |
| Both pilgrimages begin inside the picture that was pressed. Three ways of walking are compared | `app/experiences/[slug]/` |

It leaves open: the colour of the header and footer, how Home's collections turn, the places of a saint, *Sit with me*,
About, and the way through the pilgrimages.

## How this site differs from the study

- **It is written from scratch.** The study was one page of scripts for trying ideas. Its measurements, colours and words are
  here, its code is not.
- **Every part of a profile has an address**, so it can be shared and the way back works.
- **All saints have covers**, not a chosen few. Their colours follow the rule the museum's app uses.
- **The footer stands on the line of the header.** In the study they were 36 px apart.
- **Words on covers, prints and dates are larger** than in the study wherever they were below 12 px.
- **Pune is not among the places of Baba's life.** The study showed it there because Hazrat Babajan lived there. On this
  site a place belongs to a saint only if it is part of that life.
- **Nothing filters the wall of saints.** For 164 of 265 no tradition is recorded, so a filter would hide most of them.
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
3. Until the two admins come together, what editors change on the live site reaches this one with `npm run content:pull`.
4. **What the law asks for.** The footer has the live site's imprint and privacy policy. The live site also has cookie settings
   and a contact form for corrections (`/contact`), and the designer is working on both. This site sets no cookies, stores
   nothing in the browser and counts no visits, so it needs a cookie notice only once that changes.
5. Old addresses: `/saints/…`, `/places/…`, `/traditions/…`, `/map` and `/about` are the same here, and `next.config.ts`
   redirects the ones that changed.
6. Pictures of the archive (`/media/…`) are files of the live site, which this site passes on. Before it takes over the
   address, `MEDIA_ORIGIN` has to say where those files are then, or they have to lie in `public/media/`.
7. Hosting: a Node server with `npm run build && npm start`, or a container.
8. The server makes every size of a picture when somebody first asks for it, and then keeps it in `.next/cache/images`. That
   takes a moment, so keep this folder from one release to the next, and open the main pages once on a phone and a laptop
   before visitors do.
