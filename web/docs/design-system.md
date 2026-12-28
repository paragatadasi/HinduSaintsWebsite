# Design system

See it live at `/design` (preview stage). This page says why it looks the way it does and what to use when.

## The idea

A printed book of saints that has learned to move. Ivory paper, one serif, large quiet titles, and colour only where
somebody is: on covers, posters and prints. A page never competes with the face or the story on it.

## Type

One family, Georgia. Android has no Georgia and gets Gelasio, which has the same widths, so a title breaks at the same
word everywhere. There are twelve voices, and each has one job (`styles/type.css`): `type-display` for the name of a page
down to `type-caps` for what kind of thing something is. Sizes grow in a straight line from a phone 390 px wide to a laptop
1440 px wide. On a wider screen a rem grows, and everything with it, by a quarter at most.

Titles have two voices. One phrase leans, like a second person speaking: *Keep Shama* **with you**. Names of saints lean on
their last line. `lib/design/names.ts` and `titles.ts` decide where a name breaks, so nobody sets a cover by hand.

## Grounds

A ground is a colour with everything that is written on it. They are in `styles/tokens.css`:

| Ground | For |
| --- | --- |
| `paper` | Every page, unless there is a reason |
| `parchment` | Openings of light portraits, light covers |
| `linen` | A band that is only a little apart from the page. Never a cover |
| `sand` | The band of quotations. Never a cover |
| `charcoal` | Old photographs, black and white as they are, as on About. Never a cover |
| `dawn` `sunset` | The light around the large red sun, and that sun with words on it: About, and where a letter has arrived. Never a cover |
| `oxblood` `ochre` `teal` `forest` `night` | Covers, prints, and one dark band on a page |
| `marigold` `blush` `clay` `vermilion` `rose` `plum` `indigo` `sky` `petrol`, with `parchment` `forest` `celadon` | Posters of stories, essays and collections, and the openings of their pages. They are seen from afar and may be strong |
| `terracotta` `madder` `celadon` | Only where a painting goes on into the page: Ashtavinayak, the Twelve Forests, the Lotus Pond |

Each defines `--surface`, `--raised`, `--text`, `--quiet`, `--accent`, `--line` and `--marked`. The check measures that all
words on all grounds have a contrast of 4.5 or more. The red sun has the same colour everywhere.

The grounds of posters define `--pale` as well: the same colour, far lighter. It is the side a film stands on, and there the
ground itself is the large plain sun. Nothing is written on it. The check measures that the ring around a film shows on it.

A saint's ground follows from the portrait (`lib/design/cover-ground.ts`), by the same rule as in the museum's app. A
portrait without colour is printed in one ink of its ground, a portrait in colour keeps its colours.

## Posters

One colour, one large thing, and the title set into the picture. Bold and quiet at once: nothing on a poster is decoration.

- The picture is two wide and three high and stands on exactly the ground of the poster. `<Poster>` sets the saint's name
  above it, and the title and a promise below. The words are real text, so they can be searched, read aloud and corrected.
- The line above the title stands on plain ground, without a halo or a veil. So every picture leaves its upper ninth free
  wherever that line stands. A long name takes two lines on a small poster, and the second one pushes the picture down.
- Posters that stand together go through `labelled()` (`lib/design/poster-label.ts`). As soon as there are several kinds, the
  line above says what each is, Story, Essay, Watch or Collection, and not whom it is about.
- `arrangeTitle()` finds the lines of a title and the largest type they fit in. Where the picture leaves room for it
  elsewhere, `title` in `content/art.json` says so.
- A story, an essay and a collection open with their poster (`<PosterOpening>`): on a phone as wide as the page, on a laptop
  beside the words, with the name of whoever it is about.
- A saint is shown as somebody has photographed, drawn or painted them, cut out and printed in one ink, never as a machine
  imagines them. Everything else, a stroke, an object, an animal, may be painted. In a painted scene a saint is seen from behind.
- Krishna, Ganesha and the Divine Mother keep their own colours and ornaments. Only what is around them is taken away.
- Arranged by hand, not by a grid: large, cut off by an edge, never in the middle. A head or a crown is never cut off: on a
  laptop `focus` in `content/art.json` says which part of the poster stands beside the words.

How to make the picture of a new one: `content/README.md`, "The picture of a poster".

## Space

`--space-1` to `--space-10`. Between the parts of a page only `<Band>` decides. Everything begins at `--gutter`, the logo
like titles, texts and walls, and only what moves sideways runs on to the edge of the screen. Text is never wider than
`--width-reading`.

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

### What a chat shows for a link

Every page says which picture belongs to a link that leads to it (`lib/share.ts`). A saint, a story and a place show their own.
Home and the pages that lead on have a banner, 1200 × 630, with a headline and our name. A phone shows it no wider than 300 px,
so nothing else stands on it. The words are those of the page, and the pictures those of the site.

The banners are drawn on `/design/cards` (preview stage) and kept as pictures in `public/art/cards/`. To change one, change it
there, open that page in a window at least 1300 px wide, take a picture of the banner ("Capture node screenshot" in the tools of
Chrome), cut it to 1200 × 630 and save it as WebP under its old name. A chat keeps what it has fetched for days or weeks. Telegram
looks again when somebody sends the address to its @WebpageBot.

## Movement

`--quick` a colour, `--calm` something opens, `--slow` a scene turns, all with `--settle`: fast at first and never past
the target. A deck follows the finger exactly and only then settles. A cover grows into the page it opens (`<Morph>`).
With reduced motion nothing travels, and everything still works.

On the timeline a finger goes through a crowd (`app/timeline/mingle.ts`, arithmetic in `lib/design/lens.ts`). Up and down it
scrolls the page. Sideways, or after a short rest, it opens the crowd: the faces around it make room, and whoever is meant
rises above it as a `Cover`. Lifting opens their page, but only if they could be seen for a moment, so a flick opens nobody.
A mouse is a finger that always touches, and the arrow keys go from face to face.

Everything printed that opens something answers the hand in one way. The sheet comes forward from the wall, its picture comes
closer, half a sun rises at its foot, and what it promises is underlined. Under a finger it gives way a little, and there is
a light where it is touched. Covers, posters and prints do so already. A new kind of sheet gets the class `forward` and
`<Answer />` as its last child (`components/pictures/answer.tsx`).

A fan of covers and the turntable of the collections turn to the card a mouse rests on. So somebody who looks around finds more
and more of them, and sees that there are more than fit on the screen. A mouse that only passes means nobody, and after a turn it
has to move on before it can mean the card that lies below it then. The card in the middle opens. Pulling, two fingers on a
trackpad, the arrows and a click turn them, too, and a finger brings a card to the middle first.

In the sky (`components/sky/sky.module.css`) the faces travel by `translate` and `scale`, and the threads follow them. Three rules
keep that calm on a phone:

- A thread fades by `--light`, never by `opacity`. Otherwise every thread is a sheet of its own in the memory of a phone, and
  nothing is left for the night and the faces: they are missing for whole frames.
- How large everybody is after a step is known at once. Only the night around them grows or shrinks slowly.
- A new face waits for its portrait, and a name that changes its lines or its side comes once its face has nearly arrived.

## Landscapes

The panorama on Home, the entrances on other pages, the arches on Experiences and the two pilgrimages are cut from layers of
paper: a band of hills, a tree, a temple, a flag. One number decides about everything, the hour of a day or the place on a road:
the colours of the sky, where the sun stands, how far each layer has passed. So an arrival, a drag, a swipe and a button look
the same. The arithmetic is in `lib/design/landscape.ts`, the layers and their small movements in `components/landscape/`. They
are drawn for this site and show no real place, and `art.json` says so for each of them.

An entrance (`components/landscape/entrance.tsx`) shows one hour of that day in the middle of another page. It is not measured:
`lib/design/entrance.ts` says the same places in hundredths of its window, so nothing jumps, and a pilgrimage grows out of it as
it does out of the panorama on Home. The entrance to a room to sit in shows its painting at night.

The constellation and the pond grow out of the picture that leads to them, on Home and on *Experiences*. `departure.ts` keeps a
copy of that picture when somebody presses it, and `way-in.ts` draws on a sheet above the new page, while `useArrival` lets the
page itself take part. Every experience says in its own `arrival.ts` what happens. Four rules make that a way and not a wait:

- A key, the wheel or a press ends it at once, and still does what it was meant to do.
- There is none with less movement, on the way back, from any other link and with the address itself.
- It begins with exactly what somebody pressed, and ends with exactly what the page would have shown without it.
- Its pictures are fetched while the page before rests (`<Ahead>`), never while somebody scrolls, and not if data is saved.

A pilgrimage (`app/experiences/[slug]/`) is made of a few files with one job each. `lib/design/road.ts` knows how long the
road is, `lib/design/pilgrimages.ts` what stands where and at which hour, `lib/design/lines.ts` and `words.ts` where a text
ends. `walker.ts` turns scrolling into walking, and `scenery.ts` draws. Three rules keep the way smooth on a phone:

- Only `transform`, `opacity` and `visibility` change while somebody walks.
- What cannot be seen doesn't move: stars rest by day, and birds at night. Home does the same (`data-out`).
- Nothing asks the page for a measure on the way. Everything is measured when somebody arrives, and when the window changes.

Words on a landscape use `--type-scene-hero`, `-lead` and `-body` where they stand beside the picture. They grow with the
height of the window, too, because they have to end above the hills. On a laptop a text that is still too long moves up while
people scroll, on a phone it ends at a whole line, and *Read more* shows it at once.

## What do I use for …

| I need | Use |
| --- | --- |
| to open the page of a saint | `Hero` |
| to open a place or a tradition, with its print | `PrintOpening` |
| to open a story, an essay or a collection | `PosterOpening` |
| the page of a film | `ToWatch` (`app/stories/[slug]/`). It has two sides: the film stays on the left, on a pale tone of its poster, where the full colour comes up from the foot as a large sun, and everything else goes by on the right. On a phone the film fills the screen, and the text comes up over it |
| to open a page with words alone | `PageOpening` |
| words in a landscape from edge to edge | `Scene` |
| a landscape that moves | `Land` for each layer, `Orb` for the sun and the moon, `Stars`, `Cuts` and `Grain`, all from `components/landscape/` |
| to let a page grow out of the picture that leads there | `printOf` where it is pressed, `useArrival` on the page, `openWay` for what happens in between |
| a small landscape that nobody walks through | the same layers in `Breeze`, which moves them only while they are in sight |
| one part of a page | `Band`, `lined` where a text has ended and something else begins, `joined` where it begins right below a colour |
| the thin line above a page that can be looked at in more than one way | `Bar`, with `Choices` and one tool |
| the name of a part, with a tool at the other end | `SectionHead`, `quiet` where it only leads on |
| parts of a record at their own addresses | `Ribbon`, and `Part` around what one of them holds. A part with nothing in it is not offered, and a single one needs no ribbon. Once the opening is out of sight the ribbon says whose parts these are, so it needs the `name` |
| the people of a place or a tradition | `People`. One or two are introduced, more stand as a wall |
| the large red sun, with a few words on it | `LargeSun`. It sets at the end of About, and `rises` where something has been given |
| what is told about a saint, a place or a tradition | `Told`: collections, stories, films and essays, all as posters. One or two stand in the middle with their first words. From three on they are a `PosterDeck` |
| posters in a row without an end | `PosterDeck`, as on Home. With a `line` for each, it says something about the one in front |
| ways into what is not a text: a room to sit in, a pilgrimage, the pond | `Doors`: one landscape across the page (`Entrance`), and up to four quiet links below it. `lib/library/doors.ts` decides which experience belongs most closely to the page. There is never a second landscape |
| all stories and essays, or all places and traditions, of a collection | `PosterWall`, `PrintWall`. A poster on the wall says Story, Essay or Watch, not whose story it is |
| any other wall below a title in the middle of the page | the class `wall-middle`. Its last row stands in the middle, too |
| places and traditions without a picture | `Names`, with the faces of their saints. `PrintWall` sets them below those with one |
| further reading that stays quiet | `LineShelf`, with `getLines(records)` |
| the end of a story, a film or an essay | `Around`: its echoes, the way into an experience, more like it, and then quietly where it is collected, its people, its places. Beside a film it is a column. There its people come first, and the way into an experience is left to the page, which has it across both sides |
| what two stories share | `Echoes`: a small poster of the other one, and the words beside it, as one link. Each poster stands alone with its words, so it keeps the name of its saint, whatever kinds there are |
| the small picture of anything in the library | `Thumb` |
| one saint | `Cover`, with `inDeck` where one card lies in front: only that one shows an arrow. Small and in a sentence: `Medallion`, among hundreds: `Face`. With `glimpse` a cover shows that small file until its own has come |
| somebody who enters a text | A line in the text itself ([content/README.md](../content/README.md)). `Prose` makes a large portrait of it, the first at the right and the next at the left, and the words run around them. Whoever lays out the text says with `--out` how far a portrait may stand out of the column. `--beside-reading` goes to the edge of a phone |
| a saint to sit with, as a flower on the water | `Lotus`, with one set of pictures for all of them (`getLilies()`). `flowersFor(people)` in `lib/design/pond.ts` says which flower is whose, where it lies, and who comes in the next turn |
| water, and small lights above it | `Ripples` and `Lights`. They fill the box they stand in |
| one story, film, essay or collection | `Poster`. Any picture can stand on a poster, one that was made for it fills it. `inLink` where it is small and part of a link that says more |
| a post of ours, with its cover and what was written under it | `Post`. The cover opens all of its pages over the whole screen, as `Slides` does, and whichever page was read last goes back into it |
| one place or tradition, as a link or as a choice | `Print` |
| the door to an experience | `Arch`, only on Experiences. In it stands a print, or `Doorway`: the first scene of a pilgrimage |
| all saints in one fan, and the sun that leads to one of them | `Encounter`, with `getFan()` from the library and `useFan()` for the order of this visit |
| cards of which one lies in front | `Deck` with `useDeck` and `DeckControls`. `useNamedDeck` where what was chosen should stand in the address (`/map#puri`). `fan` for faces, `turning` for collections, `row` for stories. Of more than 40 cards only those near the front are on the page. A row without an end is mixed by colour first: `assorted(posters)`. Where it lies open to both sides it begins in the middle: `useDeck(count, middleOf(count))`, and `centredOn(one, row)` brings somebody there. The first few of many, one of them with a face: `firstFew(posters, 4)` |
| a shelf that runs on beyond the edge | `Rail`, `quiet` at the end of a text. In a column `--to-edge` says how far the edge is |
| any other window that a finger or a trackpad pulls sideways | `feel()` from `components/movement/hand.ts`. The page still scrolls up and down over it |
| to choose on a map or in the sky | the class `beside`: the picture first, then `Chosen` with the one that was chosen |
| the people of what was chosen, inside of `Chosen` | `SmallCovers` |
| how lives are connected | `Lives`, above open water at night. With a `title` it is the whole constellation and has a bar of its own, with `of` the part of it around one saint |
| a list or an explanation over the page, until it is put away | `Leaf` |
| something that takes a while and speaks of the page, beside it | `Sheet` |
| to send a page on, to write to us about it, and the way to its post | `PageTools`, once in the opening of every record that has a page. `Hero`, `PrintOpening` and `PosterOpening` bring it along and ask for the `href` of the page. What only this page offers, such as "Read his life", stands in it and comes first. `bare` shows drawings alone. Where the words have no room, they go by themselves |
| the name of a button that is only a drawing | `Tip` in it, for whoever points at it. `news` for what just happened: "Link copied" |
| India with the portraits of the saints beside their places | `SaintsMap`. A year on `LivesLine` says who was living then |
| one place on the map, where it has no print to open with | `PlaceMap` |
| all pictures of somebody | `Gallery` |
| the pages of one of our posts, where it was painted in the look of the site | `Slides`: small in a row below the opening. The one that is touched grows over the whole screen, a finger, an arrow or a key turns to the next, and it goes back into the row where somebody stopped |
| a film | `Film`, in the proportions it was made in, so there are no dark bars beside it. With `fills` it has the whole screen of a phone while it plays. A link that promises "Watch" goes through `toWatch()` (`lib/params.ts`), and the film begins on arrival |
| words that do something | `Action`. With an arrow when it leads on, with the lotus when it leads to sitting with somebody, in the accent colour when it is the one thing to do |
| to decide or to send something | `Button`. Two answers of equal weight are both only framed, and with `aria-pressed` the given one has a tick. `filled` is the one thing a form is there for |
| to write something, in a form | `Field` for one line, `LongField` for more. `Picks` for one of a few, `Tick` for a yes. What is wrong with a field stands below it and is handed to it as `problem` |
| to say what went wrong, and what helps | `Problem`, right where it is. With `role="alert"` it speaks of the whole form |
| a card or a drawing that leads somewhere | `PageLink` around it. `later` if it stands on every page |
| a drawing that does something | `IconButton` |
| our sign | `Mark`, beside the name in the header and the footer. The icon of the browser is the same drawing |
| one of a few: All, Read, Watch | `Choices` |
| one of many, in a single line that runs on beyond the edge | `ChoicesLine` |
| everything of one kind, to look through | `FindableWall` |
| to bring one of many forward by name | `Finder`: a face in the sky, a place on the map. `tucked` where a phone has only room for its sign |
| any other field to search with | `SearchField`, `large` where searching is all a page is for |
| to search from every page | `SearchBar`, once, in the header. It finds names like the search page does, in one small file that comes when somebody reaches for the sign (`getNames()`). No letter asks the server |
| to keep something for later | `Save`, and `Passages` around a text for single sentences |
| to remember that somebody was here | `Remember`, once on every page of a saint and of a text |
| a long text | `Prose` in `Passages`, both in `Outlined`, which puts the chapters beside them when there are two or more |
| words a saint really said | `PullQuote`. In a life, `spread()` in `lib/sayings.ts` says where: never right after another quotation |
| another date or another telling, for one sentence of a life | `Notes`, above the sources |
| where a text comes from | `Sources`. One or two are quiet lines, more are a list that scrolls in its place |
| something few people need | `Disclosure` |
| nothing to show | `Empty`. It always offers a way on |

## Words

Plain and warm. A title names, an action promises exactly what happens ("Walk to eight temples", never "Discover more"),
and an empty state offers a way on. No exclamation marks, no "coming soon", no explanation of the page on the page.
Diacritics, names and quotations stay as their source has them.
The spelling is American, as in our posts: traveled, honored, center.
