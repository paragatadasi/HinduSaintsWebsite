# The profile of a saint

Shirdi Sai Baba's profile (`/saints/sri-shirdi-sai-baba`) is the model for all others. There is one template,
`app/saints/[slug]/`, and it knows nobody by name. What is known about a saint fills a section. A section with nothing in
it is not there: no empty frame, no "coming soon".

So a profile gets better by adding content, never by changing the page. If Baba's needs something new, build it for everybody.

## What fills each section

"Archive" is what hindusaints.org publishes. "Note" is `content/editorial/saints/<slug>.md`, and its fields win.

| Section | Filled by | When there is nothing |
| --- | --- | --- |
| Portrait | archive, or `portrait` in the note | a lotus on the saint's colour. A very small portrait stands in a medallion |
| Dates | `born` and `samadhi` | left out. One of them can stand alone |
| Opening sentence | `summary` in the note, or the archive's short account | left out, also when the life begins with the same words |
| Place and tradition | the first of `places` and of `traditions` | left out |
| **Life** | the text of the note, or the biography of the archive | the short account, set larger. Without that, "A life still to be told" and a way on |
| "On this page" | the `##` chapters of the life | left out |
| Notes | `## Notes` at the end of the life ([content/README.md](../content/README.md)) | left out |
| The saint's own words | `words` in the note, each with its source | left out |
| Pictures | the archive's gallery | left out |
| Sources | archive and note together | left out |
| **Connections** | `content/editorial/relations.json`, and the archive's related saints | no such part, and no way to it |
| **Places** | the archive's places. `moments` in the note says what happened there | no such part. Places without a position are listed by name |
| **Stories** | stories and collections that name the saint, and posts | no such part |
| **Experiences** | `words`, a pilgrimage, or `invitation` | no such part. *Sit with me* stays in the opening |

`partsOf()` in `app/saints/[slug]/parts.ts` decides which parts exist. The address of a missing part answers "not found".

## What makes a profile as full as Baba's

In this order, because each step does more for a visitor than the next:

1. **A life with chapters.** Published on hindusaints.org, then copied with `npm run content:pull`.
2. **A portrait at least 1,400 px wide**, without words printed on it. On a desktop the opening shows it 700 to 870 px wide,
   and sharp screens need twice that.
3. **Two rings of connections:** people this saint met, taught or learned from, and the people around those. Each with one
   or two sentences and a source. The second ring appears by itself once the first has connections of its own.
4. **Places with a position,** so there is a map, and `moments` for the ones that matter.
5. **Words the saint really said,** with their source. They also break the silence of *Sit with me*.
6. **A story** that names the saint.
