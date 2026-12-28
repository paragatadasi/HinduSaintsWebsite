# Decisions

What the team has settled, what is open, and where a different answer would go. The source is the final handoff of the
design study (`saints-testing`, 26 December 2026) unless a line says otherwise. Where things differ, this is the order: what
the team said later, then the prototype and its notes, then the first brief.

## Settled

- **Six ways in:** Saints, Stories, Traditions, Map, Experiences, About. Search beside them. The Journal is in the footer, on
  Home and in Stories. Header and footer are ivory.
- **Home** begins with the ghats at sunrise and the fan of all saints. Collections turn like a wheel, stories run straight, and
  the page ends with the Journal: the four newest essays, at least one of them with a saint on its poster. Nothing is quoted
  there.
- **All saints are in the fan on Home and Saints,** as in the museum. Seven who greet lie around the front, so it always opens
  alike, and everybody else lies behind them by chance, in a new order for each visit. *Encounter a saint* leafs through seven to
  eleven cards and opens the page of whoever comes to lie in front. So it can lead to anybody in the library. A second press
  does not wait, and a hand on the flying cards stops them. The museum's app does the same, and as fast.
- **The experiences are four hours of one day:** the eight temples at dawn, the Lotus Pond by day, the twelve forests at dusk,
  the constellation at night. Home shows them as one landscape, *Experiences* as a row of arches, both in this order.
- **Every saint has the same profile:** Life, Connections, Stories, Experiences ([profile.md](profile.md)). A part without
  content is not there, and neither is its link. Place and tradition are links in the opening, and the map shows all places.
- **A place and a tradition have a ribbon, too.** Once the opening of a page is out of sight, its ribbon says whose parts these
  are: on a laptop at its left, on a phone in place of the small drawings. Each kind of page ends in its own way: a story, a film and an essay with
  *More like this* and up to three quiet lists, a saint without any list. For a film the lists come first, so whoever is in it
  stands close to the few words about it.
- **Sit with me is the Lotus Pond.** For ten saints there is a second way, *Step inside*: a painted place at dawn, dusk and
  night. It is one view at three hours, with a lamp that burns after dark. The saint is seen from behind and known by posture,
  dress and place. Its three lights tell what a text of this site tells, and lead to a page of this site, never to one of our
  posts.
- **The Constellation of Saints shows how lives are joined,** above open water. It is one page with one name: on the first day
  it also stood at `/lives-intertwined`, which leads to it now. A line shows in which of six ways two lives are joined. How far
  apart two saints stand says nothing about rank.
- **Both pilgrimages are one walk along a road.** It begins inside the picture that was pressed. Scrolling walks, and so do
  the thread of coins, *Next stop* and the arrow keys. Each stop has its own hour of the day, and whoever comes back to the
  first temple sees it as it was in the morning. A second tap on *Next stop* hurries the walk and leaves no stop out.
- **The map shows portraits beside their places.** A year on the line below says who was living then, not where.
- **Search** finds what people have forgotten the name of: it reads the texts, too, and quotes the sentence that answers.
  Its sign in the header opens in place into a line to write on, as on hindusaints.org, and the names that fit appear right
  below it (27 December 2026). Enter leads to the page that knows the texts as well.
- **About says *Just Love*** (designed and approved on 26 December 2026). It opens with the organisation's own photograph of
  Guruji before a red sun, and ends where that sun sets. It is the only picture of him here, and nobody generates or alters
  one. The ten saints in the middle are old photographs in one tone: a mouse opens them, a finger swipes through them. The
  study's section with Saints, Traditions and Sacred Map was left out on purpose, because the header leads there.
- **No accounts, and nobody is followed who has not allowed it.** The cookie notice (`components/frame/cookies.tsx`) has the
  words of hindusaints.org and keeps the answer where that site keeps it, so nobody is asked twice. Both answers look the
  same, and until there is one it counts as no. *Cookie settings* in the footer shows it again. After a yes a random ID and
  the address of each page go to BhaktiHub, only from the real site, and never what somebody searches for. BhaktiHub is a name
  for us alone (28 December 2026): nothing on the site says it. The notice has the sentence of hindusaints.org with "we" in its
  place, which needed no new approval before the launch.
- **Pages and errors are counted without cookies,** as the notice says (`lib/counting.ts`): which page was opened, and what kind
  of thing broke where in our scripts. Nothing says who it was. The app with the CMS adds them up by the day and shows them under
  *Analytics*, as it does for hindusaints.org today.

## For the launch

Decided by the team on 25 December 2026.

- **Profiles and connections** are approved and published.
- **Twenty stories**, picked from the posts because they need next to no editing. The other drafts wait.
- **One collection for each theme week.** More can follow later.
- **My Journey is off** until Legal has agreed to it: `choices.journey` in `lib/design/choices.ts`. Nothing is stored in the
  browser meanwhile.
- **Imprint and privacy policy** are the ones the first website had (`lib/site.ts`).
- **Editors keep the admin of the first website,** at the same address and as the inbox for feedback (28 December 2026). This site
  took over all other pages ([going-live.md](going-live.md)). The review page of the drafts is to move into the admin later, as the seed of a
  new one.
- **The eight murtis of the Ashtavinayak Yatra stay as they were first painted** (28 December 2026). Newer ones follow photographs
  more closely, but the first have the right feeling. The team looks at them again after the launch: commit `da367a10` has the
  newer ones.
- **Pictures of the archive** come from the live site. Rights and credits are settled after the launch.
- **Prints of places and traditions** keep their designs. Larger versions, and prints for those without one, are painted in
  the same manner.
- A person without a portrait gets a traditional painting or print, about 800 px wide and with its origin.
- **Portraits that had been questioned stay,** 18 of them, because words, several people or an artist's hand are in the
  picture. So do the sandals of Sri Padmanabhacharya Ji Phalhari, the only picture there is.

Decided by the team on 26 December 2026.

- **A poster says whom it is about,** never the place. That holds for stories and essays, wherever posters of one kind stand
  together. Where several kinds do, in a collection, on a profile, in "More like this", each says what it is instead: Story,
  Essay, Watch or Collection (`lib/design/poster-label.ts`). On Home and on their own page all stories are one kind, whether
  to read or to watch.
- **Home mixes the stories by colour,** so that two neighbours never have the same one. The `ground` of a story is the tag for
  its main colour, and `lib/design/assortment.ts` puts them in order.
- **Posters of stories, collections and essays** have one strong colour, one large thing and the title in the picture. Where a
  good photograph, drawing or old print of the saint exists, it is that one, cut out and printed in one ink. A face is never
  generated. The colours are about as strong as the red sun ([design-system.md](design-system.md), "Posters").
- **Home's collections open on Navaratri,** the fourth of the seven names, so posters and names lie to both sides. It is always
  the one in the middle by `order`. All seven are approved, so the live site opens on it as well.
- **A collection about the Divine Mother, about Krishna or about Ganesha shows them.** The two pictures of the Mother and the one
  of Mataji (*Women of Kriya*) were given by the team, Krishna and Mayureshwar come from the two pilgrimages. They are cut out,
  and nothing about them was painted anew. The red hibiscus, the flower offered to the Mother, went from *The Ganapatyas* to
  *The call of the Divine Mother*.
- **Stories, places and traditions stand in the order of the alphabet.** The, A and An do not count.
- **The text of a collection is an overview,** about one paragraph. What the carousels of its week tell stands in it as
  essays, or as stories where they tell stories.
- **Dattatreya is an essay** until the rest of that theme week has been posted. The collection waits in `content/later/`.
- **Kriya Yoga begins with Mahavatar Babaji:** on the poster of its collection, as the heart of its circle, and with a cave in
  the Himalayas on the print of the tradition.
- **Somebody can be sat with only if there is a real photograph of them in high quality, and words whose source anybody can
  open.** At least 20 saints to begin with. Whoever has not got both has no *Sit with me* anywhere: no link, no lotus, no page
  (`lib/library/sitting.ts`). The pond has room for 16 lotuses, so more people take turns on it, and *Find a name* lists all.
- **No page gives ourselves as a source.** The files keep from which of our posts a text comes. `lib/sources.ts` leaves out our
  posts and our own pages wherever sources are named.
- **The page of a place or a tradition begins with the place or the tradition itself,** and then tells of its saints. The longer
  text of a place waits until somebody has approved it, on the preview as well. Until then its short introduction stands alone.
- **A place leads to all traditions its saints belong to.** Those an editor named for it come first. Its page calls them
  *Related traditions*.
- **Where a page leads to an experience, that experience is a landscape across the page,** as on Home, and there is one at most.
  On a saint's page their own room comes before a pilgrimage, on the page of a place or a tradition the pilgrimage before the
  rooms. The twelve forests belong to Vraj, Vrindavan, Gokul and Govardhan. Everything else is a quiet link below it. The constellation and the pond belong to nobody in particular, so there they
  are links only. A story, a film or an essay ends with the experience it speaks of. If it speaks of none, it ends with the room
  of the saint it tells of (`hostAfter` in `lib/library/doors.ts`), and an essay about several saints with none at all.
- **Whatever tells of a saint stands in one row** (28 December 2026): collections, stories, films and essays, as posters like the
  stories on Home, and below them a few words about the one in front. The nearest collection is in front first, a story comes
  after it, and an essay before it. One poster or two stand in the middle, without a row. A place and a tradition do the same.
- **Reels are stories to watch.** The first ones are those since 30 July 2026. On a phone a film fills the whole screen while
  it plays, and stays where it is until the text about it ends.
- **The page of a film has a coloured side.** On everything wider than a phone the film stays on the left to the end of the
  page, and everything about it goes by on the right. Its side is a pale tone of its poster, and a large plain sun in the
  full colour comes up behind it from the foot, as at the end of *About*. The film is always whole and never has dark bars.
  The experience it leads to closes the page across both sides, because a landscape needs the width.
- **Home shows stories before collections.** Everywhere else collections come first, as in the study.
- **The timeline shows every saint once,** in the century of their samadhi. Where none is recorded they stand among the undated,
  even if their birth is known. It is used like the museum's entrance screen: slide across the faces, and lift to open a page.
  The museum itself sorts by the middle of a life, so almost half of them stand one century earlier there.
- **The constellation opens with all lives at once,** as faces for the circles and stars for everybody else. Six saints who
  stand for the largest circles are in focus. A profile offers only the circles this saint belongs to, and none if there
  are none. While fewer than five circles are published, one life stands in the middle from the start, as before.
- **A circle is a focus, not a filter.** Its own people stand in the light, each with a name. Whoever else they are connected
  with waits at the edge of the sky, small and dim, on threads as dim as they are, and comes forward when somebody points at
  either end. Choosing one of them leaves the circle.
- **Between two lives that nothing connects directly, the words tell the shortest way,** from saint to saint, with a few words
  at every stop (`brief` in `relations.json`). The whole account of a stop is one touch away. Two lives that are connected have
  their account, as before.
- **Whoever is in focus opens their page when somebody chooses them once more** (27 December 2026). On their own page that is
  their life. The second of two quick clicks on somebody further away only belongs to the first, so nobody lands on a page by
  accident.
- **Dattatreya has two circles:** those whom devotees revere as him, and around them everybody who was devoted to him, which is more
  than belong to his tradition. The poets of bhakti come from all over India, the Alvars, Nayanmars and Varkaris among them.
- **Where a painting made for this site needs a saint, they are seen from behind.** Dhruv and Lokanath Goswami in the twelve
  forests stay as they are.
- **The long quotations that close the two pilgrimages stay,** with author and book below them.
- **One tradition has one entry.** The CMS had two of the Jaiguru Sampradaya and three of the Nath Sampradaya. The team had them
  combined there on 27 December 2026, and the old addresses lead to the one that is left. Ganga Giri Maharaj, the only member of
  two of them, now stands among the Naths and the Varkaris.
- **A line with saints here has an entry of its own** (28 December 2026): Pushtimarg, the lines of Madhva and Nimbarka, the Radha
  Vallabh Sampradaya, the Vaishnavas of Assam (*Ekasarana*), the Sufis and the Tamil Siddhas. Its saints leave the wider tradition
  they stood in (`insteadOf`). Only the disciples of Vijay Krishna Goswami, the *Lineage of Gosaiji*, stand in Gaudiya Vaishnavism
  as well. A tradition within another keeps its own page for now. An order among them, and a way to walk through it, is planned
  for later. The Lingayats wait until the team knows whether they and the Virashaivas are one.
- **Every place is listed once** (28 December 2026). The team went through all places and traditions of the archive: wrong links
  left, missing ones came, and what stood there twice or under a note became one place. The old addresses lead to the new ones
  (`content/moved.json`). A place says in which state it lies, or in which other country.
- **Avadhoots are everybody who lived as one** (28 December 2026). They have no order in common, so the entry is called just that.
  It says so itself, in the words of our own theme week. The address is still `/traditions/avadhoot-sampradaya`.
- **Shirdi Sai Baba stands in two traditions,** that of his devotees and that of Dattatreya, whose incarnation some see in him.
  Mekan Dada belongs to the second one too, because Dattatreya is named as one of his gurus. To worship Dattatreya, or to be
  compared with him, is not enough.
- **Left as they are** (28 December 2026): Meher Baba is not in the Sai tradition, and Baba Sri Chand is not in Sikhi. Ramgulam Das
  stays among the Sri Vaishnavas. Baba Balia has no tradition for now, because no source names one.
- **The cards of the traditions show nothing but the name** (27 December 2026). The place below it, like *Belur Math* or *Shirdi*,
  stands in the opening of the tradition's own page.
- **A place and a tradition never share a print.** The Sai tradition has the fire of Dwarkamai, the Ramakrishna Order a swan on
  the water, Gaudiya Vaishnavism the *khol*, and the Dattatreya tradition the audumbar tree with the cow and the four dogs.
- **The words of a poster need no halo** (27 December 2026). The line above the title stands on plain ground, and the pictures
  make room for it. *Twenty-five questions* and *The Ramayana in five days* had looked like a pair. Now one shows Venabai before
  a large question mark, and the other Molla, seen from behind, who writes below five suns.
- **A likeness is never altered.** Of saints who lived before photography, an existing picture may be used even if nobody knows who
  made it, as on the posters of Akka Mahadevi and Venabai.
- **The collection on Navaratri goes through the nights in their order.** Its posters say the day before the kind, and those for the
  day after the nine nights say Dussehra. Wherever one of its stories names the festival, it leads to its night in the essay.
- **Portraits in a text are large** (28 December 2026). They take turns at its right and its left, and the words run around
  them, so everybody is met by their face. It is the photograph of *Sit with me* where there is one. A quotation beside a
  portrait begins at the edge, as the text does, because in the middle its lines would jump where the portrait ends. A new
  chapter waits until the portrait of the one before has ended. Who made a photograph stands in small lines below the text.
  Whoever is met in many texts has another photograph in each, where we have them, as Anandamayi Ma does. Every text whose
  people we have a good picture of shows them, and it never repeats the picture of its poster. The posters stay as they are.
- **An echo is a hook, not an explanation** (28 December 2026). A few words are enough, like *Who is the child here?* The small
  poster beside them says whose story it is. What happens in both is kept beside it in the file (`inFull`), for what may be made
  of the echoes later. No page shows it.
- **A quotation is one piece** (28 December 2026): the words, what they mean in English, and small below them who said them or
  where they stand. A name or a source is never set as if it were the quotation. Where a saint's own words join a life, they do
  not follow right on another quotation.
- **No text begins with the line that stands above it.** Where the tagline came from the first sentence, that sentence goes.
- **The search in the header does not say that nothing was found** (28 December 2026), because it looks at names only. Its last
  line leads to the page that looks into all texts. This is until the search is better: "Sant Ravidas" should find Sri Ravidas.
- **She is Venabai here,** though the CMS still writes Vena Bai. The search knows both.
- **A saint is called what their own order calls them** (28 December 2026): *Ramakrishna Paramahamsa* and *Paramahansa Yogananda*, in
  every text and in the address. The CMS has other spellings (`wording.json`), and the old addresses lead here (`moved.json`). The
  search finds them however somebody writes them.
- **The order in which texts are approved does not matter.** An approved one may lead to a draft. On the live site its words then
  stand without the link until the draft is approved too.
- **These words stay as they are,** though the team knows the doubts (27 December 2026): that the sultan let Sanatana Goswami go
  (`the-ones-who-followed-the-call`, page 7), the names "Tanasa" and "Rajabani" (`the-murti-that-called-him`), "red leadstone"
  (`tales-from-chinchwad`, page 8), the "strange illness" of `sri-upasani-maharaj`, the call for help in the text about
  `sri-sri-108-kishor-das-maharaj`, and names spelled in several ways on the pages of our posts. The mural at the end of the text
  about `sri-ballu-mama` is left out.

Taken over from version 21 of the design, which the team sent on 27 December 2026.

- **The Constellation of Saints and the Lotus Pond grow out of their pictures,** on Home and on *Experiences*. The night comes
  forward until its stars are the faces of the saints, and the lotus opens until every petal is the lotus of one saint. It takes
  four seconds, and whoever does anything is there at once. All other links open the two pages as they are.
- **The night on Home is engraved** like the other hours: a red sun sinks into open waves, below golden leaves and a
  constellation. The page of the constellation has the same night and the same waves.
- **On that page a bar holds everything that can be done:** a step back, how to read the web, a surprise, a name to find, and the
  way back to the beginning. On a phone the finder is a sign that opens. Unlike in the study, the sky opens with all lives at once,
  as the team decided before.
- **What can be done with a page stands in its opening:** *Share*, which is *Copy link* on a computer, *Feedback* and
  *Instagram*. They are on every saint, place, tradition, story, film, essay, collection and pilgrimage. On a profile and on a
  pilgrimage they are drawings, and each says its name when somebody points at it. The header has only the search.
- **Instagram leads to the post a page grew out of,** and from a saint to the newest post about them. One that only names
  somebody doesn't count, and without a post there is no sign. 252 of 271 saints have one. It is a way to the post and not a
  source: our own posts are still not given as sources.
- **Our posts open on the site** (28 December 2026). On a profile the cover of a post grows into all of its pages, and what was
  written under it can be read to the end. The way to Instagram is one small sign beside it. `lib/captions.ts` leaves out what
  makes sense only there, such as *Stay tuned for some reels!* The last page of four posts speaks of our own house and not of
  the saint, so it stays out, and so does the one on the death of Radha Ma: her life tells of it in words the team has chosen
  (`PAGES_LEFT_OUT` in `scripts/pull-archive.ts`). So do seven pages of six posts that tell what the lives leave out on purpose.
  The words below two of these posts follow the lives, too (`wording.json`).
- **On Windows the sheet for sharing stays closed.** In version 17 of the study, *Share* closed the browser of somebody who
  tested it on a laptop, and nobody knows why. So a Windows laptop copies the address, even if it says that it is a tablet.
- **Feedback opens beside the page it is about.** *Contact us* in the footer opens the same form about nothing in particular.
  Topics, fields and rules are those of hindusaints.org, the words are new and approved (28 December 2026). On a computer the
  fields are written in the size of the sentence above them. Nobody is thanked for a note that did not arrive, and a preview
  keeps notes to itself, because people try things there, and says so.
- **We are called Hindu Saints,** with two capitals, in titles and in a sentence. Beside our sign the second word leans:
  Hindu *saints*.

## Open

| Question | Today | Who |
| --- | --- | --- |
| My Journey | Off, see above | Legal |

A decision that is made moves up in this file. Rejected answers are not kept in the code.

## How this site differs from the study

- **It is written from scratch.** The study was one page of scripts for trying ideas. Its measurements, colours and words are
  here, its code is not.
- **Every part of a profile, a place or a tradition has an address**, so it can be shared and the way back works.
- **The first part of a place or a tradition is its own text**, before its saints, as the team asked. A profile has no part
  for places: they are links in the opening, and what a saint did there stands on the page of the place. The old address
  `/saints/…/places` leads to the profile.
- **All saints have covers**, not a chosen few. Their colours follow the rule the museum's app uses. No two neighbours in the
  fan have the same one.
- **The footer stands on the line of the header.** In the study they were 36 px apart.
- **Words on covers, prints and dates are larger** than in the study wherever they were below 12 px.
- **Pune is not among the places of Baba's life.** The study showed it there because Hazrat Babajan lived there. On this
  site a place belongs to a saint only if it is part of that life.
- **The pilgrimages have no shutter any more.** It stuttered on phones. Now the land passes by, and nothing in it is painted
  anew while somebody walks. The teal evening is a little darker below than in the study, so that the words on it can be read.
- **Quotations at the end of a pilgrimage are whole there,** and nowhere cut to a line that fits.
- **The great tree of the Ashtavinayak is smaller in a window that is nearly square,** so it keeps clear of the words. The study
  made the words narrower, and then fewer of them were in sight.
- **A story and an essay keep their way to sit with the saint** in the opening. The study has only *Share*, *Feedback* and
  *Instagram* there.
- **The fan of saints turns to the one a mouse rests on.** The editor tried two versions on 26 December 2026. In the other one the
  card rose where it was and opened with one click, but it did not show that there are more saints than can be seen. The one
  that turns asks for a little more: the card leaves the mouse, and whoever wants to open it follows it to the middle.
- **With a mouse in Safari the page bounces at its ends.** To keep them still, as everywhere else, would stop the wheel over
  every deck and landscape there (WebKit bug 281300). See `styles/base.css`.
- **Nothing filters the wall of saints.** For 63 of 271 no tradition is recorded, so a filter would hide every fourth.
  Search finds everybody, also by their other names.

## Technology

- **Next.js 16**, while the app with the CMS is on 15. Version 15 receives security fixes until 31 January 2027 only.
- **Files instead of a database.** The design study had no database, and the live one is reached only by its own app. The
  library (`lib/library/`) is the one place that would change.
- **The app with the CMS stands on its own.** Nothing here is built or tested together with it, and both are released at once.

## What the launch rests on

This site has been the public one since 28 December 2026 ([going-live.md](going-live.md)).

- **Only what is published is shown.** Texts of drafts never reach the live stage. Their pictures do: `public/art/` is part of
  every build, and whoever knows a name can open one. Take out what has not been approved.
- **What the law asks for.** The footer has the imprint and the privacy policy that were there before, and the cookie notice with
  *Cookie settings*. The feedback form asks for a yes to the privacy policy.
- **Old addresses still work.** `/saints/…`, `/places/…`, `/traditions/…`, `/map` and `/about` stayed the same, and
  `content/moved.json` and `next.config.ts` lead on from the ones that changed. A search somebody has saved leads to the new search.
