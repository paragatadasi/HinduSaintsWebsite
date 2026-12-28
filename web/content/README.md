# Content

Two shelves, a drawer, and three lists.

| Where | What | Who writes it |
| --- | --- | --- |
| `archive/` | Everything hindusaints.org publishes today: saints, places, traditions, posts | `npm run content:pull`. Never edit it by hand |
| `editorial/` | New writing for this site: stories, collections, essays, pilgrimages, notes on saints, relationships | People, one Markdown file each |
| `later/` | Drafts that wait: 16 stories, 9 collections, 4 essays and a tradition, most of them from the design study. The collection on Dattatreya waits until the rest of its week has been posted, and the one on the six Goswamis, with two of its essays, until the sources of their quotations are found. The Lingayats wait until the team knows whether they and the Virashaivas are one. The site does not read them. Whoever brings one back moves it to `editorial/` and gives it a new picture | Nobody, for now |
| `art.json` | Every picture in `public/art`: size, what it shows, what kind of picture it is, credit | Whoever adds a picture |
| `moved.json` | Saints, places and traditions that had another address or a page of their own once, and which page it leads to now. `null` stands for the list of all. Where the CMS still uses the old name, `npm run content:pull` writes the new one | Whoever gives a page another address, or sees that `npm run content:pull` names one that is gone |
| `namesakes.json` | The few places where a name belongs to somebody else ([the links to saints](#the-links-to-saints)) | Whoever finds such a link |

`lib/library/schema.ts` says exactly which fields each record has, and `npm run content:check` checks every file,
every link between them and every picture.

## Draft and published

Every editorial file has a `status`.

- `draft`: visible only in the preview stage, with a mark. The live site behaves as if the file did not exist.
- `published`: an editor has read it, checked its sources and credits, and approved it.

Everything that came from the design study is a draft. Moving it here did not review it.

### A life that nobody has approved yet

The repository is public, so such a life stays out of it. `editorial/saints/guru-angad-dev-ji.draft.md` lies beside
`guru-angad-dev-ji.md`, git ignores it, and on the preview it takes the place of the note. The live site and a fresh copy
of the repository keep to the note. Once the life is approved, it becomes `guru-angad-dev-ji.md` with `status: published`,
and the `.draft.md` goes.

### A life that the CMS has too

A text in the note takes the place of the one from the CMS, and what the team changes there later then does not show here. So a
note has a life of its own only where it says something else. Once both say the same, take it out of the note.

## Words that leaned on Instagram

Many texts of the archive were written for Instagram, and some lean on what stood around them there: “check back tomorrow to learn
more about her husband”, or an “also” after the saint of the day before. `editorial/wording.json` says how such words read here,
where a text stands alone. It also mends quotations of which only the name, or the source, was set as one.

| Field | What |
| --- | --- |
| `saint`, `in` | Whose text, and which one: `summary` or `life` |
| `post`, `in` | Instead of a saint: the ID of a post, and `caption`. For what the life of the saint leaves out on purpose, so that the words below the post do too |
| `from` | The words as they are. They stand in that text exactly once |
| `to` | The words that take their place. Empty if they only go |
| `name`, `not` | Instead of all these: a name as it is spelled here, and the other spellings of it. It changes in every text of the archive, and in the name of the saint. In our own texts we write it like this ourselves |
| `why` | The reason, in a sentence |

Change as little as possible, and add nothing that our own texts do not say. `archive/` stays as it was pulled. Once hindusaints.org
says something else in that place, the site shows it as it is, and `npm run content:check` says which entry is out of date. What is
wrong everywhere is corrected on hindusaints.org, not here.

On a profile only the first sentences of a `summary` are seen, about 220 letters. They have to say who it is about, and make sense
without what follows. In the caption of a post, `lib/captions.ts` leaves out what makes sense only on Instagram: hashtags, small
pictures, and whatever leads to another post or to somebody there.

## A Markdown file

The file's name is its address: `editorial/stories/the-potters-test.md` is `/stories/the-potters-test`.

```markdown
---
status: draft
title: "The potter’s *test*"
subtitle: "Gora Kumbhar tapped the saints on the head like clay pots, and told Namdev he was still raw."
form: read
ground: clay
picture: /art/posters/stories/the-potters-test-2.webp
saints: [sant-sri-gora-kumbhar, sri-namdev-maharaj]
traditions: [varkari]
source:
  title: Hindu Saints, 24 February 2026
  href: "https://www.instagram.com/p/DVITvXzDZbA/"
  note: From the carousel, slides 8–10, lightly edited
---

Namdev was once in the company of great saints.
```

The first of its `saints` is the name on the poster of a story. A saint with a long name has a `shortName` for it. Where a
story is about somebody who is no saint here, such as Ma Shailaputri, `about` gives the name.

Home shows the four newest essays, and at least one of their posters has a face. A poster shows a face if the `kind` of its
picture in `art.json` is anything but `scene`. If something runs off the left edge of a poster, its entry there says
`"bleeds": true`; `npm run content:check` tells you when.

An essay has a `ground` and a poster, too, and above its title stands whom it is about. If a face is on the poster, `about` is
the name of that saint. If the essay tells of several, it says who they are together, in at most 24 letters: *The six Goswamis*,
*Pundalik and Eknath*. Without `about` it is the first of the `saints`, as in a story.

Where a text rests on more than one source, `sources` is a list of them, beside or instead of `source`. `by` says who wrote
or published it, and `part` what it is for: "Under the neem tree" for a chapter, "Picture" for the picture. One or two stand
below the text in a quiet line each, and three or more in a list. A post or a page of our own stays in the file as well, so that
we know where a text comes from, but no page names it as a source (`lib/sources.ts`).

The sign of Instagram in the opening of a page leads to such a post (`lib/library/posts.ts`): of a story, an essay, a collection
or a pilgrimage to its `source`, of a place or a tradition to the first post among its `sources`. So the one that tells most about it
stands first there. A saint has the newest post that the archive files under them. Where it files none, but the `source` of the
note is a post about this saint, and not one that only names them, the note says `post: source`. Never make up an address: open
the post, and copy the one it has.

A place shows its `summary` at once, and the text below it only when its `status` is `published`, on the preview as well.

Words a saint really said stand in the note of the saint, as `words`: a `text`, and the `source` it was found in. The profile
and *Sit with me* show them. A quotation with `status: draft` waits for an editor although the note itself is published, and
only the preview shows it. `told: true` says that the life quotes it too, a little differently, so the profile leaves it out.
`attributed: true` says that everybody gives these words as theirs but no book does. The profile then writes “Attributed to …”.

Somebody can be sat with when their note has a `photograph`, and at least one quotation whose source has a link that does not
lead to one of our posts. `photograph` is the path of a picture in `art.json`, or the word `portrait` where the portrait is a
photograph itself. Look at it closely before you write it: no painting, nothing colored or drawn over, sharp, the whole head, and
600 pixels on the shorter side at least. Without it nothing on the site leads to *Sit with me* for this saint. `content:check`
says what is missing.

`ground` is the colour of the poster, and also the tag for it: parchment, marigold, blush, clay, vermilion, rose, plum,
indigo, sky, petrol, forest or celadon. Home mixes the posters so that two neighbours never have the same one, and avoids
two that look alike. Stories, places and traditions stand in the order of the alphabet everywhere else, by the first word
that is not The, A or An.

In the text:

| Write | For |
| --- | --- |
| `## Under the neem tree` | A chapter. Long texts get an outline from these |
| `*swayambhu*` | A word in another language, or a title |
| `[Baba](/saints/sri-shirdi-sai-baba)` | A link inside the site. `content:check` finds the ones that lead nowhere. One that leads to a draft stands as plain words on the live site until that draft is approved. A story or an essay with a link to an experience (`/experiences/twelve-forests`) ends with its landscape |
| `> The name of the Lord is your sole refuge.`, then an empty `>` line, then `> — Swami Sivananda` | Words somebody said, with who said them. The dash makes it the name. Without the empty line it runs into the words. The last line alone, `> — From the Chaitanya Bhagavat`, says where the paragraph above it comes from |
| `>` with a `\` at the end of each line, and an empty `>` between verses | A poem. The lines stay as they are |
| `![Haridas Thakur](saint:sri-haridas-thakur)` on its own line, before the paragraph that tells of them | A large portrait that leads to that saint, with the text around it: the first at the right, the next at the left. It is the photograph of *Sit with me*, or else the portrait |
| `![Neem Karoli Baba](saint:sri-neem-karoli-baba "/art/portraits/sri-neem-karoli-baba-resting.webp")` | The same with another picture of them, described in `art.json` with a `face`, or cut to 4 by 5 already. For a text whose poster shows the usual one, or a saint whom many texts show |
| `¹` or `²` behind a word, and as the last chapter `## Notes` with `1. Another source gives 1895.` | In the life of a saint: what a reader should know about a sentence. The marks lead to the notes and back |
| `![](/art/journal/a-picture.webp)` on its own line | A picture between two paragraphs, described in `art.json` |

### The links to saints

Write names as they are. The site links every saint who has a page by itself, in every text, where the name comes up for the
first time. A saint who gets a page tomorrow is linked in all of today's texts as well. It leaves out headings, quotations,
titles in italics, whoever the page is about, and people without a page.

It finds the `name`, the `shortName` and everything in `alsoKnownAs`, with and without Sri, Swami, Sant, Ji and so on. A first
name such as Namdev, or one that two saints share, only counts in a text the saint belongs to: `saints` of a story, the saints
of a place or tradition, or those with a relation to the saint whose life it is. Where it finds nobody, a link written by hand
works as always.

After new texts or new saints, `npm run content:names` lists every link with the words around it. If one leads to a namesake,
write it into `namesakes.json`: the address of the text, the saint it does not mean, and who it is.

## What leads from one thing to another

| In the note of | Write | For |
| --- | --- | --- |
| a saint | `moments`: a `place`, a sentence, and the `chapters` of the life that tell of it | What is said about this saint on the page of that place |
| a collection | `essays` and `stories`, each a list of slugs | What stands on its page, in this order. The text of the collection itself is short: about one paragraph |
| a collection | `steps`: a list of a `name` and the slugs that belong to it (`of`) | The days of a festival. Its posters then stand day by day, and say the day before the kind: Day 1 • Watch. What belongs to no day comes first |
| a collection | `order`: a number | Its place among the collections. Home names the first seven, and opens on the one in the middle |
| a collection | `pilgrimage: twelve-forests` | Its landscape across the page, below the stories |
| a pilgrimage | `places` and `traditions`, each a list of slugs | Their *Experiences* begin with its landscape |
| a stop of a pilgrimage | `at: vrindavan` | The place on the map it lies at, where the two have different names. The page of that place leads to the stop |
| a tradition | `insteadOf`, a list of slugs | The wider traditions its saints stood in before it had an entry. They leave those as soon as this one is shown, even where the archive still names them there |
| a story to read or an essay | `slides: /art/slides/tales-from-chinchwad` | The pages of its post, in a row below the poster. A touch opens them over the whole screen. The folder holds nothing else, and `01.webp` comes first |
| a story to watch | `film.src` | The film: `/media/…` is one of the live site, `/films/…` lies in `public/films/` |
| a story to watch | `film.still` | One picture out of the film, seen before it plays |
| a story to watch | `film.captions` | Subtitles as WebVTT. A film in which somebody speaks needs them, unless its words are in the picture |

## Relations

`editorial/relations.json` holds what connects two lives: who (`between`), how (`kind`), the `account` in two or three
sentences, and its `source`. `brief` says the same in at most 60 characters. It is read where a way from one saint to another
leads over several: *Meher Baba lay down before Sai Baba in Shirdi.* It has to be understood without the account, so it names
at least one of the two, and it keeps “it is said” where the account does.

## Circles

`editorial/circles.json` holds the groups that can be chosen in *The Constellation of Saints*. A profile offers only those
the saint belongs to. Seen from all lives, each circle with a `heart` is there from the start: the face of that saint, with
the title of the circle below. `major` makes it one of the few large ones. Everybody in a circle needs a connection with
somebody else in it. Whoever they are connected with outside of it waits at the edge of the sky, and needs no entry here.

## Echoes

`editorial/echoes.json` holds pairs of stories and essays in which something alike happens, or that belong together: Karmabai
and Namdev, who both set food before the Lord as children and waited for Him to come. `between` names the two. `echo` says what
they share, best in one short line that makes somebody curious: *Who is the child here?* or *The saints called in their dreams
to Vraj.* It may be longer where the link needs it, up to 260 characters. Both pages show the same words, below the text and
beside a small poster of the other one, so they have to fit on either. They say nothing that the two texts don't say themselves.

`inFull` keeps the whole of it where `echo` says less: what happens in the one and in the other, in two or three sentences. No
page shows it. It is there for whoever makes something else of the echoes one day.

What stands first in the file comes first on a page, and three are enough for one text. An echo with `status: draft` waits for
an editor, and only the preview shows it. A published one is on the live site as soon as both of its texts are. A text without
an echo has no such part.

## A picture

Put it in `public/art/` as WebP, twice as large as anybody sees it: 800 px wide for prints and arches, 1200 px for posters,
2400 px for scenes and banners. Many of today's pictures come from the study and are much smaller. `art.json` notes which ones.

Describe it in `art.json`: its size, `alt` for people who cannot see it, its `kind`, who made it and under which licence
(`credit`), and the page it comes from (`origin`). Where a face or another heart of the picture has to stay in sight,
`focus` says where it is, in percent from the left and from the top.

A portrait is cut around the `face`: its middle, its width and its height, as fractions of the picture. Where something at an
edge must not be cut through, such as a signature, `within` says which part a cut may show: left, top, width and height, as
fractions too.

### The pages of a post

Only a post that is illustrated in the look of the site has them here: no photo collages, no pages of plain text. A story that
was one part of a post has only the pages of that part. They are 4:5, saved as WebP 1080 px wide at quality 68. That is about
90 KB for each.

A saint's posts come from the archive, as they stand on Instagram. Where a page of one gives a wrong date, it is drawn again. The
new page lies in `art/posts/<day>-<saint>/<page>.webp`, `replaces` in `art.json` names the archive's page it stands for, and its
`note` what stood there. A wrong sentence in the words of a post is corrected in `editorial/wording.json`.

They keep the titles, the counts and the order they were posted with. Only plain mistakes are corrected in the picture: a
misprint, a wrong name, a fact. `note` says what changed, and the better page has a new name, `13-2.webp`, because browsers keep
the old one.

`alt` says in one or two sentences what is written and what is painted there, because somebody who cannot see the page has nothing
else. Their `kind` is `slide`.

### The picture of a poster

It belongs in `public/art/posters/`, 1200 × 1800 px, without any words. The site sets the title on it, as real text.

- **One colour.** The whole picture stands on the exact colour of its `ground` (`styles/tokens.css`), up to every edge.
- **One large thing**, seen from close by, cut off by an edge if it likes, never in the middle and never symmetrical.
- **A saint is never generated.** Where a good original exists, it is cut out and printed in one ink: a photograph, or else a
  drawing, a print or a painting somebody made. A single brushstroke may stand behind it. Where there is none, the poster
  shows a thing from the story, or the saint from behind.
- **Room for the title** at the foot, over the lower third. If the picture leaves it elsewhere, `title` in `art.json` says
  where: `x` and `y` of its lower left corner, its `width`, all in percent, and how many `lines` fit.
- **Room for the line above it:** the upper ninth is plain ground. Only at the right, beyond the words, something may reach over
  it. On a phone a long name takes two lines and pushes the picture down by a sixteenth of its height, so look at the small
  poster as well (`/design`, "Every poster"): a face, white cloth or anything bright ends above the title even there.
- `focus` says which part a wide cut shows: `y: 0` is the upper end, `y: 100` the lower one.

A story, an essay or a collection without such a poster can have any other picture. It then stands above the title and sinks into
the ground. While the poster of a draft is not painted yet, `/art/posters/blank.webp` stands in for it. `content:check`
refuses to publish a story with that one.

**A better version gets a new name**, such as `the-potters-test-2.webp`, and the text gets the new name, too. Under the
old one, browsers go on showing the old picture for a month.

## What must stay true

- A quotation is given with its source, in its original language where we have it, and never invented or completed.
- Diacritics, names and credits stay as they are.
- What somebody recorded, what devotees believe and what an editor wrote stay distinguishable, in words. For what is handed
  down, write “It is said that …”, “Tradition says that …” or “Devotees say that …”. Never “It is told that …” or
  “Tradition tells that …”: in English somebody tells a story, and says that something happened.
- Belonging to the same group is never written as a meeting.
- Nothing about the museum's rooms, vitrines or relics belongs here.
- One picture of Guruji: the organisation's own photograph, which opens About. Nobody generates, redraws or alters one.
