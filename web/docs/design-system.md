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

A ground is a colour with everything that is written on it. Eight of them, in `styles/tokens.css`:

| Ground | For |
| --- | --- |
| `paper` | Every page, unless there is a reason |
| `parchment` | Openings of light portraits, light covers |
| `sand` | The band of quotations. Never a cover |
| `oxblood` `ochre` `teal` `forest` `night` | Covers, posters, prints, and one dark band on a page |

Each defines `--surface`, `--raised`, `--text`, `--quiet`, `--accent`, `--line` and `--marked`. The check measures that all
words on all grounds have a contrast of 4.5 or more. The red sun has the same colour everywhere.

A saint's ground follows from the portrait (`lib/design/cover-ground.ts`), by the same rule as in the museum's app. A
portrait without colour is printed in one ink of its ground, a portrait in colour keeps its colours.

## Space

`--space-1` to `--space-10`. Between the parts of a page only `<Band>` decides. Text keeps `--gutter` to the edge of the
screen, rows of things may go to `--gutter-wide`. Text is never wider than `--width-reading`.

## Pictures

| What it shows | How it appears |
| --- | --- |
| A saint | `<Crop>`: framed around the face, so all eyes meet the visitor at one height |
| A drawn scene, a print, an object | `<Picture>`: whole, or filling its box around its focus |
| Pictures from an archive | `<Gallery>`: whole, never cropped, with their captions |

Nothing in a picture is ever altered. Cropping, one ink, and fading into a ground are all there is.

## Movement

`--quick` a colour, `--calm` something opens, `--slow` a scene turns, all with `--settle`: fast at first and never past
the target. A deck follows the finger exactly and only then settles. A cover grows into the page it opens (`<Morph>`).
With reduced motion nothing travels, and everything still works.

## What do I use for …

| I need | Use |
| --- | --- |
| to open the page of a record: saint, place, tradition, collection | `Hero` |
| to open a page with words alone | `PageOpening` |
| words in a landscape from edge to edge | `Scene` |
| one part of a page | `Band` |
| the name of a part, with a tool at the other end | `SectionHead` |
| parts of a record at their own addresses | `Ribbon` |
| a wall of saints below a title | `SaintShelf` |
| stories, films, essays, collections below a title | `ReadingShelf` |
| places and traditions below a title | `PrintShelf` |
| further reading that stays quiet | `LineShelf`, with `getLines(records)` |
| one saint | `Cover`, small and in a sentence: `Medallion` |
| one story, film, essay or collection | `Poster`, an essay with its first lines: `EssayPrint` |
| one place or tradition, as a link or as a choice | `Print` |
| the door to an experience | `Arch`, only on Experiences |
| a few saints and the sun, as on Home and Saints | `Encounter` |
| cards of which one lies in front | `Deck` with `useDeck` and `DeckControls`. `useNamedDeck` where what was chosen should stand in the address (`/map#puri`). `fan` for faces, `turning` for collections, `row` for stories |
| a shelf that runs on beyond the edge | `Rail` |
| a way with its stops | `Way`, `named` when there are only a few |
| to choose on a map, a timeline or in the sky | the class `beside`: the picture first, then `Chosen` with the one that was chosen |
| all pictures of somebody | `Gallery` |
| a film | `Film` |
| words that do something | `Action`. With an arrow when it leads on, in the accent colour when it is the one thing to do |
| a drawing that does something | `IconButton` |
| one of a few: All, Read, Watch | `Choices` |
| everything of one kind, to look through | `FindableWall` |
| to bring one of many forward by name | `Finder`: a face in the sky, a place on the map |
| any other field to search with | `SearchField` |
| to keep something for later | `Save`, and `Passages` around a text for single sentences |
| a long text | `Prose` in `Passages`, with `Outline` beside it when it has chapters |
| words a saint really said | `PullQuote` |
| where a text comes from | `Sources` |
| something few people need | `Disclosure` |
| nothing to show | `Empty`. It always offers a way on |

## Words

Plain and warm. A title names, an action promises exactly what happens ("Walk to eight temples", never "Discover more"),
and an empty state offers a way on. No exclamation marks, no "coming soon", no explanation of the page on the page.
Diacritics, names and quotations stay as their source has them.
