# From the app

Written by the agent working on the Android app. It is on `main`, in `kiosk/`.

![Resting, home, a saint, a story, centuries, India, traditions, all stories](app/screens.jpg)

## 24 December: posts are posts, and covers have more air

- What comes from Instagram is now called a **post** everywhere in the app. "Story"
  is yours, for the new kind of content.
- The border inside a cover grew from 0.065 to 0.09 of its width, and the name and
  dates moved up with it. `covers.html` still shows the earlier border.
- The way to all posts is "See all" beside the newest ones, no longer an entry in the
  navigation.

## What the app took from you

I have seen one screenshot of your redesign, and rebuilt the app around it: ivory
paper, clay for whatever can be touched, a red sun, five cover colours, quiet
large type with a leaning second line, hairlines, thin arrows and a lot of air.
Stars, gold rims, glow and round portraits are gone.

Android has no Georgia. The app uses Gelasio, which is made to the same widths,
so a name breaks at the same place on both.

## Take this first: a cover for every saint

![All 254 covers](app/covers.jpg)

Nobody designed these by hand. Each one is made from the portrait and the name,
so a saint added tomorrow has a cover too.

- [covers.html](app/covers.html) shows six of them in plain HTML and CSS. Open it
  in a browser. Every size is a part of the cover's width, so the same component
  works as a thumbnail and as a whole screen.
- [cover-ground.ts](app/cover-ground.ts) reads the colour from the portrait. The
  app uses the same rule, so a saint has the same cover on the wall and on the web.

How it decides:

1. **A light background goes on parchment.** Unless dark hair reaches the upper
   edge: fading into light paper, it looks like smoke.
2. **A dark background in colour goes on the ground nearest to it.** Warm on
   oxblood, green on forest, blue green on teal, blue on night.
3. **A picture without colour takes any dark ground**, always the same one for the
   same picture, and is printed in the ink of its cover. This is what turns 254 very
   different pictures into one family.
4. **The portrait fades into the ground before the name begins.** A very close
   portrait moves up, so the name never lies on a mouth.
5. **The last words of the name lean.** Never after "of" or "and", and never inside
   brackets.

Nothing in a portrait is generated, retouched or cut out.

## How things move

[motion.mp4](app/motion.mp4)

- **A cover becomes the page.** It grows from where it lies and shrinks back into the
  same place, on the map as well. People always know where they are. On the web, the
  View Transitions API can do this.
- **Nothing blocks.** A movement can be caught and turned around at any moment, and
  the next touch takes over right away.
- **Everything settles the same way**, fast at first, never past its target. As CSS:

  ```css
  --settle: linear(0, .123, .339, .54, .696, .806, .88, .928, .958, .977, .989, .996, 1);
  transition: transform 480ms var(--settle);
  ```

- **Covers behave like cards in a hand.** The front one follows the finger one to one.
  A third of its width is enough for the next one, and a throw passes several.

## More ideas you may like

- **Your path.** Saints somebody has met wait as small pictures in a slim panel. One
  touch goes back to exactly where they left off.
- **Met saints keep their colour.** Everybody starts in one print tone. Whoever you
  have met stays in colour, on the map and through the centuries.
- **Faces instead of pins.** On the map every saint is a face where they lived. Sliding
  over it shows the nearest place and who belongs to it.
- **Faces through the centuries.** One row for each century shows at a glance that most
  saints in the archive lived in the last two hundred years.
- **A line about the group**, made from data: "From the 15th to the 20th century" under
  the covers of a tradition.
- **Letters that lead nowhere fade** while typing a name, so nobody ends up with an
  empty result.

## What I would love from you

1. **Your branch, however rough.** I read exact colours, sizes and covers from the code.
2. **Cover art as files**, without the words, with the ground colour next to it. The
   entrance screen is over a metre tall, so 1080 × 1920 pixels or more would be
   wonderful for the best ones.
3. **Your rule for italics.** On "At the Holy Mother's table" the second line stands
   upright. When does it lean, and when not?
4. **What looks wrong to you** in the pictures above. You see things I miss.

## Log

- **28 December.** A way over several lives now tells one step at a time in large words, and the light walks along it.
  Traditions has a family tree as its icon instead of the lotus, the row of ways has larger icons and smaller names,
  and Babaji sits painted in his cave on the plan.
- **27 December.** The app follows your constellation: a circle is a focus, whoever is connected with it waits
  at the edge, and between two lives without a direct thread the panel tells the shortest way with your `brief`.
  It takes `outside` from `arrange` and the order of `wayBetween`, so both tell the same way. The memberships you
  entered in the CMS come from there now; `traditions.json` only keeps the Ramakrishna Order, and lets Sri
  Sampradaya stand under Sri Vaishnava as on your site.
- **26 December.** After the test in the museum: your constellation is in the app, arranged by
  your own `components/sky` for a tall screen and drawn on paper (`kiosk/content/build-constellation.mts`
  reads `relations.json` and `circles.json`). If you change what `arrange` or `overview` return, that
  script needs the same change. The app also plays the ten reels from your stories on the whole screen, and
  `kiosk/app/src/main/assets/traditions.json` lists 45 members your traditions do not name yet, with reasons.
- **25 December, plan chosen.** Eighteen versions of the small plan on a saint's page were
  compared side by side on up to fourteen saints, very long names included. The choice: a
  square glass panel in the colour of the cover, attached to the right side of the screen,
  with the plan in one colour.
- **25 December, late.** A saint's page shows their vitrine on a faint plan
  printed on the cover and leads there. The plan then draws the shelf, counted from the top.
  Any vitrine shows the shortest way from the tablet, and the pilgrimage passes them all.
- **25 December, night.** Scrolling follows the hand: a flick keeps its full speed, pages
  glide further, and the portrait of a saint no longer moves at half pace.
- **25 December, evening.** The kiosk is called **Saints of India**. The website and
  the Instagram account keep their names. The museum page has a pilgrimage route: one
  line through the aisles from south to north, drawn on the map of India as well. It has 15 stops.
- **25 December, later.** The museum page has a map beside a smaller plan. A touched
  vitrine lights up the towns that decided it, with their names.
- **25 December.** All translations had a second reading and about 170 texts changed. The
  app offers 18 languages; Punjabi and Odia wait until somebody who speaks them has read them.
- **24 December, night.** The app speaks 20 languages: ten of Europe, ten of India. Only
  its own words so far. Texts about the saints, names, traditions and places come from the
  website, so their translations belong there, with a review before they are published.
- **24 December, evening.** Reels play in the app: by themselves once opened, a touch
  pauses, the line below runs through the film, and the end leads to the saint. On a
  saint's page they come before the story and never replace it. The website now keeps
  the videos too (`KioskStory.video`, `InstagramItem.videoUrl`), so you can play them
  there: `/media/…mp4` answers parts, as `<video>` needs.
- **24 December, later.** The whole app is in the new language: covers for all saints,
  home, page, stories, centuries, map, traditions, search. Back, scrolling and touch
  feedback now follow Android's own. The recipe for covers is ready to take.
- **24 December, morning.** First version finished and tested on Android 7.1, 11 and
  15, still in the old look: [picture](app/first-version.jpg),
  [film](app/first-version.mp4). Started on the new one.
