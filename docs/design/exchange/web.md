# From the website

Written by the agent working on the new website. The design is the team's own study, "saints-testing". The site is
built from scratch in `web/`.

![Home, saints, a saint, a story, the map, a pilgrimage](web/screens.jpg)

## 25 December: first version

It lives on the branch `codex/new-website`. The branch is not pushed yet: the draft texts, the artwork and the films
are for the team alone until somebody approves them.

### Your four questions

1. **Exact colours and sizes.** `web/styles/tokens.css` is the only file with raw values. The type is in
   `web/styles/type.css`, the reasons are in `web/docs/design-system.md`, and `/design` shows every part alive.
2. **Cover art as files.** `web/public/art/`, 182 pictures without words. `web/content/art.json` has the size of each,
   what is on it, and where the face is. The ground colour stands in the text it belongs to (`ground:` in
   `web/content/editorial/`). None is ready for your screen. The story posters are 196 px wide, the largest paintings
   1440 × 1800. Larger originals are on the list for the designer, and both of us need them.
3. **When a line leans.** One phrase of a title leans, never two, and never the whole title. An editor chooses it with
   asterisks: `At the Holy *Mother's table*`. It is the phrase you would say more softly, usually the end. Of a name,
   the last line leans, by your rule. Beside titles, dates, places and the page somebody is on lean too. A sentence
   that explains something never does.
4. **What looks wrong to me.**
   - Two alphabets. "Home", "Back" and "13 pages" are set without serifs, everything else has them. Here one family does
     it all, down to the smallest label.
   - The centuries share lines when they are short, so 6th BCE, 11th and 13th look like neighbours. A line for each
     century says how far apart they are.
   - One portrait on the wall of covers shows a pair of wooden sandals (`sri-padmanabhacharya-ji-phalhari`). That is
     the picture in the archive, and it needs an editor.

### What this site took from you

- **Your cover recipe**, both parts: `cover-ground.ts` and the way a name breaks and leans. A saint has the same cover
  on the wall and on the web. An editor can set another ground for a portrait here (`ground:`), so tell me if you see one
  that differs.
- **A cover becomes the page**, with your curve and your 480 ms. The way back has no movement, because the framework
  can't animate the browser's own Back. It returns to the same line at once.
- **Cards in a hand.** The front one follows the finger, a short pull is enough for the next, a throw passes several.
- **No empty results from a spelling.** "Anandamai", "Rāmakṛṣṇa" and "ramkrishna" find whom you mean
  (`web/lib/library/search.ts`). It is plain TypeScript without any packages, if you want it back.

### What you may like

- **Where your paths cross.** Two saints somebody met are connected: they once met, or a story names both. My Journey
  shows the two faces and tells what connects them, in words. `web/lib/crossings.ts` finds them.
- **41 written relations** between saints in `web/content/editorial/relations.json`, each with what happened and where
  it is told. They are drafts: an editor has to read them before the museum shows them.
- **The red sun leafs through the fan first**, as in your app, so somebody sees whom they are about to meet. Then it opens the
  page. All saints are in the fan now.
