# Hindu Saints, the new website

This folder is a website of its own: its own `package.json`, no import from the rest of the repository, no database.
The site that is live today is the app in the repository's root. `docs/decisions.md` says how the two relate, what the
team has settled and what is still open.

Read this file, then `docs/design-system.md`. To write or change content, read `content/README.md`.

```sh
npm run dev      # http://localhost:3100, drafts included
npm run check    # types, lint, design, content, tests. Run it before you say that something is done
npm run build    # only what is published. SITE_STAGE=preview adds the drafts
```

Pictures of the archive come from the live website. Before you open pages again and again, keep them on this computer
(`npm run content:pictures`): it is faster, and the live website is spared.

`/design` shows the components that many pages share, in all their states and with real records.

## Where things are

| Folder | What is in it |
| --- | --- |
| `app/` | One folder for each address. A page asks the library for a record and arranges components |
| `components/` | `actions` to touch · `pictures` to see · `movement` decks, rails, ways · `reading` texts · `shelves` sections of records · `gathering` the parts of a place or a tradition · `frame` what a page is made of · `type` titles · `states` empty and draft · `map` India on paper · `sky` lives and their threads · `water` who floats on it · `landscape` layers of paper that move together |
| `styles/` | `tokens.css` every raw value · `type.css` twelve voices · `layout.css` widths and walls · `motion.css` from page to page |
| `lib/library/` | Content, ready to show. `index.ts` lists every question a page may ask, `records.ts` what it gets back |
| `lib/design/` | Rules that need arithmetic: where a name breaks, how a portrait is cropped, which ink it is printed in |
| `content/` | The published archive, the new writing, and the list of pictures |

## How to make a page

`app/saints/[slug]/` is the example. It is a layout, two short pages and one small stylesheet.

1. Ask the library: `const saint = await getSaint(slug); if (!saint) notFound();`. Nothing in `app/` or `components/`
   reads a file or knows about drafts.
2. Open with `<Hero>` (a saint), `<PrintOpening>` (a place or a tradition), `<PosterOpening>` (anything to read),
   `<PageOpening>` (words alone) or `<Scene>` (a landscape). One `h1` for each page. The first three bring `<PageTools>`, to
   share the page and to write to us about it. A record that opens in another way needs them, too.
3. Stack `<Band>`s. They alone decide how much air is between the parts of a page and how wide a part is.
4. Fill them with components. For lists of records there are shelves and walls (`components/shelves/`), and an empty one
   is not there at all.
5. Write a stylesheet beside the page only for how *this* page arranges things.
6. Give it `metadata`, and `openGraph: await shared(picture)` if it has a picture of its own. Whoever is sent the link sees it.
   Every other page shows the river of Home. Where the address has a slug, also `generateStaticParams` with `paramsOf()` and
   `ensureStatic = "navigation"`. Without them the build stops.
7. Say `first` for the pictures that are in sight when the page opens. All others wait until somebody comes near.

Every record goes through the same template. Leave out what is not known, together with its link. Never fill a gap with
somebody else's words, and never write "coming soon".

## Rules that the checks enforce

- No colour, font, px or rem outside `styles/tokens.css`. Inside a component `em`, `%`, `cqw` and `fr` are fine.
- Two widths change the layout: `@media (width >= 720px)` and `@media (width >= 1080px)`. Write for a phone first.
- `:hover` is for a colour or a line, and stands in `@media (hover: hover)`, written exactly so. On a touch screen it would
  stay after the finger has gone. Some laptops with a touchscreen deny that they have a mouse: `FollowsHand`
  (`components/frame/follows-hand.tsx`) finds these words in the style sheets and corrects the answer.
- Whatever moves, grows or comes forward asks for `[data-pointed]` and `[data-pressed]`, or for `--up` and `--press`, which
  follow from them (`styles/base.css`). `AnswersHand` (`components/frame/answers-hand.tsx`) sets them. `:hover` and `:active`
  are also there while the page slides below a mouse that lies still, and when a finger rests before it scrolls: every poster
  on the way came forward, and that made slow scrolling stutter.
- No `style`, except `style={vars({ "--x": … })}` for a measurement only the data knows.
- No `<img>`, no `next/image` and no `next/link` in `app/`: use `<Picture>`, `<Crop>`, `<Action>`, `<PageLink>`.
- Every link leads somewhere. Addresses are typed, and `content:check` follows the ones in texts.

## Rules that only you can keep

- **Colour comes from the ground.** Put `data-ground` on an element (or `ground` on a `<Band>`) and everything inside
  follows. A component uses `--text`, `--quiet`, `--accent`, `--line`, `--raised`, and never asks where it lies.
- **A component has no margin and no width of its own.** Whoever places it decides both.
- **One phrase of a title leans**, at most, and always through `<Lean>`: `"Keep Shama *with you*"`.
- **Nothing to touch is smaller than `--size-touch`**, and everything can be reached and seen with the keyboard.
- **Movement** uses `--quick`, `--calm`, `--slow` and `--settle`. They switch themselves off for people who asked for
  less movement. Whatever moves by itself or by script has to ask `prefers-reduced-motion`.
- **Films and sound** begin when somebody chooses them and stop when they leave.
- **Words on buttons promise exactly what happens.** An action that is explained nearby is named badly.
- **Say what something is evidence of.** A photograph, a painting and a drawn scene are different things
  (`PictureKind`), and so are a meeting, a teacher, a devotion and a mere association (`RelationKind`).
- **Never** generate or alter a picture of a saint: crop it, cut it out of its background, print it in one ink, or leave it. In
  a painted scene a saint is seen from behind. Of Guruji (Paramahamsa Vishwananda) there is one picture, the
  organisation's own photograph on About: **never** generate or alter one. No quotation without its source. Nothing about the
  museum's rooms or relics.

## What is easy to get wrong here

- **Pages stay in memory after somebody leaves them**, hidden, with their state. Close what is open in the cleanup of
  an effect, stop films there, and use `useId` for ids.
- **A hidden page still hears the address.** `useSearchParams` and `usePathname` change in it while somebody is elsewhere.
  Never copy them into state: take what the address says from the props of your page (`app/search/`).
- **A hidden page is still a neighbour in the document**, behind the page that is shown. `:last-child` and `:has(+ …)`
  can meet it. Let a part of a page look back at the one before it (`band.module.css`).
- **A rule about the whole page is asked all the time.** The browser asks `html:has(…)` again with every step of a carousel
  and every piece of code it loads, and looks at all of the page anew. On Home that made scrolling stutter. Whoever has
  something to say about the whole page marks its root (`lib/design/mark-page.ts`). `npm run design:check` finds such rules.
- **A number that moves something goes on to everything inside it**, and the browser looks at all of that again with every
  step. Where nothing inside needs it, set it back on the children, as the cards of a deck do (`deck.module.css`).
- **A canvas unpacks an `<img>` in the moment it draws it**, and whoever scrolls just then feels it. `clothOf`
  (`components/landscape/flutter.ts`) unpacks a picture beforehand, beside the page.
- **A record morphs once on a page.** Two `<Morph>` of the same record have one name, and the change to another page fails.
  Where it stands a second time, leave `<Morph>` out, or give it a name of its own that the other page knows as well, like the
  cards of the fan (`of="fan"`).
- **What grows into a page is the picture as it stands there.** `<Morph>` goes around the element with the soft edge, not into
  it, or the edge jumps in at the end. Words that lie on the picture are a second element in the same `<Morph>` and come in
  above it (`<PosterOpening>`). Outside, the picture covers them until it has arrived.
- `next dev` loads nothing ahead. Judge speed and the growing covers only with `npm run build && npm start`.
- `searchParams`, `cookies()` and anything random need `<Suspense>` around them. Everything else is built once.
- There are no route options such as `dynamic` or `revalidate` in this setup. They break the build.
- **Give every effect braces.** In Chrome `scrollTo()` returns a Promise. Without braces React takes it for the cleanup
  and calls it when the page is left, and the page breaks. TypeScript doesn't notice, `npm run design:check` does.
- `getComputedStyle` of a hidden page is empty. Measure in the effect of a page that can be seen.
- **An observer that measures belongs into `useLayoutEffect`.** The cleanup of `useEffect` comes only after the page is
  hidden, so its observer still meets a page without sizes and refs without elements (`app/timeline/timeline.tsx`).
- CSS modules rename more than classes: keyframes, grid areas and highlights too. A script takes the name from `styles`.
- **Never override a property that a shared component sets itself.** The order of the stylesheets isn't fixed, so either
  of the two may win. A component offers what may change as a custom property, with its default in `:where()`
  (`sheet.module.css`), or it gets a prop.
- An absolutely positioned child of a grid is measured against its grid area. Set `grid-area: auto` on it.
- **Safari gives no focus to a link or button somebody touched.** What a touch should do belongs into the click itself.
  `onFocus` is only for the keyboard (`app/_home/collection-deck.tsx`).
- **After a change of page the focus is looked after** (`components/frame/keeps-focus.tsx`): it goes to the beginning, and on
  the way back to the link somebody had opened. A page that wants it elsewhere sets it in an effect of its own.
- **A choice goes into the address with `keepInAddress()`** (`lib/address.ts`). `history.replaceState(null, …)` makes Next
  give up a page that is on its way, so on a slow line the next touch is lost.
- **Everything works on an iPhone with iOS 16.4 and on Android 7 (Chrome 119)**, which some people cannot update. TypeScript
  knows only the language of that time here. It says nothing about newer functions of the browser: ask whether they are
  there. On Windows 7 (Chrome 109) and Android 6 every page opens and can be read: `instrumentation-client.ts` brings the
  functions they lack, and `@supports not (…)` another way for colours. A value with `var()` cannot have an older one before
  it: the browser takes the last line and only then finds that it cannot use it.
- **Parts of a drawing don't fade by `opacity`** where there are many of them or they are drawn enlarged. Chrome lays each one
  on a sheet of its own, on a phone up to several screens large. When its memory is full, the rest of the page is missing for
  whole frames, and it flickers. Fade `stroke-opacity` or `fill-opacity` (`--light` in `components/sky/thread.module.css`). The
  same goes for a picture inside of a `<Crop>` or a `<Face>`: it is larger than what is seen of it, so fade what is around it.
- **A field in something that sticks to the top pushes the page up with every letter**, because the browser keeps
  `scroll-padding-top` clear above whatever somebody writes. While they write there the page is marked and gives that room back
  (`data-searching` in `styles/base.css`). `click()` of Playwright does the same to a page: in a test, click at a place.
- **A listener that may stop a scroll makes every scroll wait for it**, and a slow hand on a trackpad also sends single pixels
  sideways. So a carousel listens to a wheel or a finger only where somebody means it: `isAsked()` and `sideways()`
  (`components/movement/sideways.ts`).
- **Whatever is drawn over a control lets a touch through**: `pointer-events: none`. Otherwise the first drag of a slider goes
  well, and the next one begins on a stroke of its ruler and moves nothing.
- **Many visitors have an old phone and a slow network.** A page loads what is on it. Before a script loads anything for later,
  it asks `savesData()` (`lib/design/saves-data.ts`), and a link that stands on every page is `later`.
- **Nothing heavy begins while somebody scrolls.** A large scene that starts to move, or pictures for later that have to be
  unpacked, wait for `whenStill()` (`components/movement/still.ts`). The sunrise on Home once loaded the pictures of the whole
  day as it began, and phones stuttered just there.
- **What others are measured by doesn't grow slowly.** If children use `cqw` or `%`, each frame lays all of them out anew, and
  they jump at the beginning. Give the container its new size at once and let only the space around it grow.
- An iPhone paints the strips above and below the page in the colour of `<body>`. A page that fills the whole screen puts
  its ground on `<body>` while it is open (`app/sit/[slug]/room.tsx`).
- While you work, a page that answers `notFound()` reports an "Invariant … static shell". It is Next's own mistake, and
  the built site answers 404.
- A `<ul>` keeps its meaning only if its children are `<li>`. The walls and rows in `layout.css` expect that.
- Georgia has no arrows and no stars. Use `<Icon>`. A new drawing joins `components/icon.tsx` with the same stroke.

## A new component

Make one when a second place needs the same thing, or when a page becomes easier to read. Look at `/design` first: it
may exist. Put it into the folder that says what it is for, write one sentence above it that says when to use it, give it
records and not twelve props, and show it in `app/design/`. Do not add a variant for a single page: arrange, or ask.

## Before you say that it is done

Run `npm run check`. Then look, at 390 and at 1440 pixels and once in between, at a record with everything
(`sri-shirdi-sai-baba`) and at one with almost nothing (`sri-bhakta-ramadasu`). Go through it with the Tab key, and once
with reduced motion. A screenshot cannot show whether a drag, a filter or the way back works: try them.

Most visitors come with an iPhone. On a Mac with Xcode, `xcrun simctl openurl booted http://localhost:3100/map` opens a page
in the real Safari of a running simulator, and `xcrun simctl io booted screenshot map.png` photographs it. Look at what moves on
Android, too. A page has less memory there. In an emulator `adb reverse tcp:3100 tcp:3100` leads to the same address, and
`adb shell screenrecord` makes a film to go through frame by frame.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
