# Content

Two shelves, and a list of pictures.

| Where | What | Who writes it |
| --- | --- | --- |
| `archive/` | Everything hindusaints.org publishes today: saints, places, traditions, posts | `npm run content:pull`. Never edit it by hand |
| `editorial/` | New writing for this site: stories, collections, essays, pilgrimages, notes on saints, relationships | People, one Markdown file each |
| `art.json` | Every picture in `public/art`: size, what it shows, what kind of picture it is, credit | Whoever adds a picture |

`lib/library/schema.ts` says exactly which fields each record has, and `npm run content:check` checks every file,
every link between them and every picture.

## Draft and published

Every editorial file has a `status`.

- `draft`: visible only in the preview stage, with a mark. The live site behaves as if the file did not exist.
- `published`: an editor has read it, checked its sources and credits, and approved it.

Everything that came from the design study is a draft. Moving it here did not review it.

## A Markdown file

The file's name is its address: `editorial/stories/keep-shama-with-you.md` is `/stories/keep-shama-with-you`.

```markdown
---
status: draft
title: "Keep Shama *with you*"
subtitle: In Shirdi, the way to Baba often led through one of his closest devotees.
form: read
over: Shirdi
ground: parchment
picture: /art/posters/keep-shama-with-you.webp
saints: [sri-shirdi-sai-baba, shama]
places: [shirdi]
source:
  title: Hindu Saints, 8 October 2026
  href: https://www.instagram.com/p/DeOpYK7DQm1/
  note: Excerpt from the caption
---

There is another sweet form of blurred identity.
```

In the text:

| Write | For |
| --- | --- |
| `## Under the neem tree` | A chapter. Long texts get an outline from these |
| `*swayambhu*` | A word in another language, or a title |
| `[Baba](/saints/sri-shirdi-sai-baba)` | A link inside the site. `content:check` finds the ones that lead nowhere |
| `> The name of the Lord is your sole refuge.`, then an empty `>` line, then `> — Swami Sivananda` | Words somebody said, with who said them. The dash makes it the name. Without the empty line it runs into the words |
| `>` with a `\` at the end of each line | A verse. The lines stay as they are |
| `![Haridas Thakur](saint:sri-haridas-thakur)` on its own line | A small portrait that leads to that saint |
| `¹` or `²` behind a word, and as the last chapter `## Notes` with `1. Another source gives 1895.` | In the life of a saint: what a reader should know about a sentence. The marks lead to the notes and back |
| `![](/art/journal/a-branch-for-each-soul-2.webp)` on its own line | A picture between two paragraphs, described in `art.json` |

## What leads from one thing to another

| In the note of | Write | For |
| --- | --- | --- |
| a saint | `moments`: a `place`, a sentence, and the `chapters` of the life that tell of it | What stands beside the map of this life |
| a collection | `pilgrimage: twelve-forests` | Its stops at the end of the collection, each of them a way in |
| a story to watch | `film.still` | One picture out of the film, seen before it plays |
| a tradition | `banner` | The picture its own page opens with, where that is not its print |

## A picture

Put it in `public/art/` as WebP, twice as large as anybody sees it: 800 px wide for posters, prints and arches, 2400 px for
scenes and banners. Many of today's pictures come from the study and are much smaller. `art.json` notes which ones.

Describe it in `art.json`: its size, `alt` for people who cannot see it, its `kind`, and who made it (`credit`). Where a face
or another heart of the picture has to stay in sight, `focus` says where it is, in percent from the left and from the top.

**A better version gets a new name**, such as `keep-shama-with-you-2.webp`, and the text gets the new name, too. Under the
old one, browsers go on showing the old picture for a month.

## What must stay true

- A quotation is given with its source, in its original language where we have it, and never invented or completed.
- Diacritics, names and credits stay as they are.
- What somebody recorded, what devotees believe and what an editor wrote stay distinguishable, in words.
- Belonging to the same group is never written as a meeting.
- Nothing about the museum's rooms, vitrines or relics belongs here.
- No picture of Guruji. The dedication on About is text until the team supplies its own artwork.
