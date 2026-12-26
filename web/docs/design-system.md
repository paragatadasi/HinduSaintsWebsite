# Design system

See it live at `/design` (preview stage). This page says why it looks the way it does and what to use when.

## The idea

A printed book of saints that has learned to move. Ivory paper, one serif, large quiet titles, and colour only where
somebody is: on covers, posters and prints. A page never competes with the face or the story on it.

## Type

One family, Georgia. Android has no Georgia and gets Gelasio, which has the same widths, so a title breaks at the same
word everywhere. There are twelve voices, and each has one job (`styles/type.css`): `type-display` for the name of a page
down to `type-caps` for what kind of thing something is. Sizes grow in a straight line from a phone 390 px wide to a laptop
1440 px wide.

Titles have two voices. One phrase leans, like a second person speaking: *Keep Shama* **with you**. Names of saints lean on
their last line. `lib/design/names.ts` and `titles.ts` decide where a name breaks, so nobody sets a cover by hand.

## Grounds

A ground is a colour with everything that is written on it. They are in `styles/tokens.css`:

| Ground | For |
| --- | --- |
| `paper` | Every page, unless there is a reason |
| `parchment` | Openings of light portraits, light covers |
| `sand` | The band of quotations. Never a cover |
| `oxblood` `ochre` `teal` `forest` `night` | Covers, prints, and one dark band on a page |
| `marigold` `blush` `clay` `vermilion` `rose` `plum` `indigo` `sky` `petrol`, with `parchment` `forest` `celadon` | Posters of stories and collections, and the openings of their pages. They are seen from afar and may be strong |
| `terracotta` `madder` `celadon` | Only where a painting goes on into the page: Ashtavinayak, the Twelve Forests, the Lotus Pond |

Each defines `--surface`, `--raised`, `--text`, `--quiet`, `--accent`, `--line` and `--marked`. The check measures that all
words on all grounds have a contrast of 4.5 or more. The red sun has the same colour everywhere.

A saint's ground follows from the portrait (`lib/design/cover-ground.ts`), by the same rule as in the museum's app. A
portrait without colour is printed in one ink of its ground, a portrait in colour keeps its colours.

## Posters

One colour, one large thing, and the title set into the picture. Bold and quiet at once: nothing on a poster is decoration.

- The picture is two wide and three high and stands on exactly the ground of the poster. `<Poster>` sets the saint's name
  above it, and the title and a promise below. The words are real text, so they can be searched, read aloud and corrected.
- `arrangeTitle()` finds the lines of a title and the largest type they fit in. Where the picture leaves room for it
  elsewhere, `title` in `content/art.json` says so.
- A story opens with its poster (`<PosterOpening>`): on a phone as wide as the page, on a laptop beside the words.
- A saint is shown as somebody has photographed, drawn or painted them, cut out and printed in one ink, never as a machine
  imagines them. Everything else, a stroke, an object, an animal, may be painted.
- Arranged by hand, not by a grid: large, cut off by an edge, never in the middle.

How to make the picture of a new one: `content/README.md`, "The picture of a poster".

## Space

`--space-1` to `--space-10`. Between the parts of a page only `<Band>` decides. Text keeps `--gutter` to the edge of the
screen, rows of things may go to `--gutter-wide`. Text is never wider than `--width-reading`.

Things that stand side by side stand on a wall (`styles/layout.css`): `wall` for covers, `wall-posters` for posters and
prints, `wall-prints` for small prints, `row` for quiet lines. The width decides how many there are in a line.

## Pictures

| What it shows | How it appears |
| --- | --- |
| A saint | `<Crop>`: framed around the face, so all eyes meet the visitor at one height |
| The picture of a poster | `<Poster>`, `<PosterOpening>`: whole, with the title on it |
| A drawn scene, a print, an object | `<Picture>`: whole, or filling its box around its focus |
| Pictures from an archive | `<Gallery>`: whole, never cropped, with their captions |

Nothing in a picture is ever altered. Cropping, cutting somebody out of a background, one ink, and fading into a ground are
all there is.

Pictures decide how fast a page opens. `sizes` says how wide one is shown, on a phone and on a laptop, and no wider: the
browser then takes a file that fits (`lib/design/widths.ts`). `first` is for the few that are in sight when the page
opens. They load before everything else, and all others when somebody comes near them.

## Movement

`--quick` a colour, `--calm` something opens, `--slow` a scene turns, all with `--settle`: fast at first and never past
the target. A deck follows the finger exactly and only then settles. A cover grows into the page it opens (`<Morph>`).
With reduced motion nothing travels, and everything still works.

## What do I use for …

| I need | Use |
| --- | --- |
| to open the page of a record: saint, place, tradition | `Hero` |
| to open a story or a collection | `PosterOpening` |
| to open a page with words alone | `PageOpening` |
| words in a landscape from edge to edge | `Scene` |
| one part of a page | `Band` |
| the thin line above a page that can be looked at in more than one way | `Bar`, with `Choices` and one tool |
| the name of a part, with a tool at the other end | `SectionHead` |
| parts of a record at their own addresses | `Ribbon` |
| a wall of saints below a title | `SaintShelf` |
| the people of a place or a tradition | `People`. One or two are introduced, more stand as a wall |
| what is told about a place or a tradition, or in a collection | `Stories`. One or two begin with their first words, more stand as a wall |
| the end of a place or a tradition: its pilgrimage, its collections | `Further` |
| stories, films, essays, collections below a title | `ReadingShelf` |
| the essays of a collection | `EssayShelf`. One lies there large, with its picture beside the words, more stand in a row |
| places and traditions below a title | `PrintShelf` |
| places and traditions without a picture | `Names`, with the faces of their saints |
| further reading that stays quiet | `LineShelf`, with `getLines(records)` |
| the end of a story or an essay: what answers it, its people, its places | `Around` |
| one saint | `Cover`, with `inDeck` where one card lies in front: only that one says the place and shows an arrow. Small and in a sentence: `Medallion`, among hundreds: `Face` |
| one saint to sit with, large and round on the water | `Afloat` |
| one story, film, essay or collection | `Poster`, an essay with the line that promises what is in it: `EssayPrint`. Any picture can stand on a poster, one that was made for it fills it |
| a post from Instagram with its first lines | `Post` |
| one place or tradition, as a link or as a choice | `Print` |
| a small print or an old photograph as the picture of a `Hero` | `Mounted` |
| the door to an experience | `Arch`, only on Experiences |
| a few saints and the sun, as on Home and Saints | `Encounter` |
| cards of which one lies in front | `Deck` with `useDeck` and `DeckControls`. `useNamedDeck` where what was chosen should stand in the address (`/map#puri`). `fan` for faces, `turning` for collections, `row` for stories. A row without an end is mixed by colour first: `assorted(posters)` |
| a shelf that runs on beyond the edge | `Rail` |
| a way with its stops | `Way`, `named` when there are only a few |
| to choose on a map, a timeline or in the sky | the class `beside`: the picture first, then `Chosen` with the one that was chosen |
| the people of what was chosen, inside of `Chosen` | `SmallCovers` |
| how lives are connected | `Lives`, in a world of its own (`components/sky/worlds.ts`). With a `start` that life is in the middle, without one all lives are seen at once |
| India with places on it, as high as the screen allows | `IndiaMap`. For the places of one life `PaperMap`, for the opening of a place `PlaceMap`, beside its print `Locator` |
| all pictures of somebody | `Gallery` |
| a film | `Film`. A link that promises "Watch" goes through `toWatch()` (`lib/params.ts`), and the film begins on arrival |
| words that do something | `Action`. With an arrow when it leads on, in the accent colour when it is the one thing to do |
| a card or a drawing that leads somewhere | `PageLink` around it. `later` if it stands on every page |
| a drawing that does something | `IconButton` |
| one of a few: All, Read, Watch | `Choices` |
| one of many, in a single line that runs on beyond the edge | `ChoicesLine` |
| everything of one kind, to look through | `FindableWall` |
| to bring one of many forward by name | `Finder`: a face in the sky, a place on the map. `tucked` where a phone has only room for its sign |
| any other field to search with | `SearchField` |
| to keep something for later | `Save`, and `Passages` around a text for single sentences |
| to remember that somebody was here | `Remember`, once on every page of a saint and of a text |
| a long text | `Prose` in `Passages`, with `Outline` beside it when it has chapters |
| words a saint really said | `PullQuote` |
| another date or another telling, for one sentence of a life | `Notes`, above the sources |
| where a text comes from | `Sources` |
| something few people need | `Disclosure` |
| nothing to show | `Empty`. It always offers a way on |

## Words

Plain and warm. A title names, an action promises exactly what happens ("Walk to eight temples", never "Discover more"),
and an empty state offers a way on. No exclamation marks, no "coming soon", no explanation of the page on the page.
Diacritics, names and quotations stay as their source has them.
The spelling is American, as in our posts: traveled, honored, center.
