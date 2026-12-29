# Why the entrance screen works as it does

The design is locked since the test in the museum (25 December 2026). Until the team asks for
more, only problems are fixed. After that test it asked for what is new here since 26 December:
the opening in one movement, reels on the whole screen, the constellation, names without a page
in the search, the drawing of Babaji, and a screen that is off at night.

The screen stands at the entrance of the museum. It is taller than most people,
its processor is slow, and visitors come alone or in groups, with a minute to
spare. Some know many of these saints, others meet them here. Nobody has read
instructions, and somebody else touched it just before.

## What follows from that

**Faces first.** The saints themselves are the way in: as covers to leaf through,
through the centuries, on the map of India, by tradition. Nothing has to be read
or typed to meet one. The sun, "Encounter a saint", chooses for those who don't
know whom to look for.

**Chance is a journey.** "Encounter a saint" leafs through seven to eleven covers
and comes to rest on somebody the visitor has not met, whose cover then opens as it
does under a finger. A second touch arrives at once, any other touch calls it off.

**One touch, one step.** Tapping does everything. Dragging adds to it (throw the
covers, slide over the map to find a place) but is never the only way. A touch is
answered in the next picture the screen draws, and nobody waits for a movement
to end: the next touch simply takes over.

**It behaves like Android.** Everybody has a phone in their pocket and knows how it
feels. Pages scroll, slow down and stretch at the end with Android's own scroller,
touches answer with its ripple, and its back gesture pulls the page away and shows
what lies behind it.

**The way back is always visible.** The narrow panel at the bottom stays on every
screen. It holds Home, Back, the path of this visit as small pictures, and the
newest posts with the way to all of them. A cover becomes the page and shrinks back into its place, on the
map as well, so visitors can see where they are. Saints they have met keep their
own colours.

**Within reach.** Everything that must be touched to get around sits in the lower
third of the screen. The top holds pictures and titles. All buttons are far
larger than the 20 mm that museums recommend. How high the screen is mounted
differs, so staff can raise the lower panel.

**It belongs to the next visitor.** After 90 seconds without a touch it asks
"Still looking?" while a sun goes down, and any touch keeps the place. A pale trace of the page
behind it says so, and leaves with the last of the sun. Twelve seconds later the sun rises again, grows,
and opens into a saint who fills the whole screen. So the way there looks the same wherever the last
visitor left, and the old page is never seen again. The sun waits above the line until the picture is
there, and new content from the website is put in place meanwhile. Then one saint after another
invites the next person.

**One of many.** On the resting screen a saint's cover turns into ink, and the view draws back
in one movement (the portrait never jumps or changes its size on the way: it is the same one in the
picture) until that saint is one small portrait among all of them. Together they are a picture of
Paramahamsa Vishwananda or of a deity, in two inks on paper, and "Saints of India *Museum*" appears
above it. A touch at any moment leads to the card of the saint it began with. There are nine
pictures, shown in turn, in `app/src/main/assets/mosaic`; `places.json` says where each saint
stands in them. They are photographs, set on paper and coloured but never distorted. Vitthal is
always shown with Rukmini. A saint added to the website later has no place in them until they
are made again; their cover is then simply followed by the next one. Whoever comes out of the rising
sun always has a place in a picture, so the first saint seen is also the first to become one of many.

**Nobody gets lost outside.** Links to Instagram and the website are QR codes,
so people take what they read with them on their own phone. No sign-in, no address
bar, no keyboard except in "Find".

**The images are sacred.** Posts are shown as the website has them. On a cover the
portrait is cropped, printed in the ink of the cover and fades into its colour.
The name begins below the face. Nothing is generated, retouched or cut out.
Missing dates or texts are left out instead of being filled in.

A reel plays by itself when it has opened, because whoever touched it asked for it.
It plays once: at the end the page turns to the saint and to more posts, so the
screen never loops in an empty hall. It plays from the tablet and fills the whole screen,
the lower panel included. A touch pauses it and shows its title, the way out and a line to
jump along; pulling it down makes it part of its page again. While it runs the screen does not ask
whether anybody is there.

## How it looks

The app and the new website share one language: ivory paper, dark brown ink, clay
for whatever can be touched, a red sun, large quiet type with a leaning second
line, hairlines, and room around everything. The covers bring the colour.

Every saint has a cover, made from the portrait and the name by a rule, so new
saints need no designer. [The exchange with the website's agent](../docs/design/exchange/app.md)
explains the rule and what each side takes from the other.

Android has no Georgia. Gelasio is free and made to the same widths.

**Eighteen languages, one touch away.** The globe in the dock opens a sheet with every
language in its own letters. Choosing one changes the words and nothing else: the
visitor stays on the same page, at the same place. The next visitor starts in the
language staff have set. While nobody is there, every other cover invites in another
language. Titles shrink before they are cut, and digits are the same everywhere, because
the vitrines carry them too. Names, the texts about the saints, traditions, places and
the regions of the museum come from the archive and are still in English: they need a
translation somebody has read, not one the app makes up. Punjabi and Odia are translated
too, but not offered until somebody who speaks them has read them (`ready` in `Words.kt`).

**The pilgrimage route is one line.** It leaves from the tablet and follows the aisles from
the south to the Himalaya, past every vitrine and through none. The ends of the rows, where
the main displays stand, are its stops before others. Every step draws the same leg on the plan
and on the map of India. The visitor walks it with two arrows at hand height, never by
itself. Touching another stop continues from there, touching any other vitrine is a look
aside, and touching a region ends the walk. It has about fifteen stops, each with saints
whose pages can be opened: nobody at an entrance taps through every vitrine.
The arrow after the last stop walks on into the cave, and Babaji's page grows out of it. A touch
on him there does the same. Before the last stop, a touch on him opens his page at once.
The order of the stops is in the private `museum.json`.

**Every vitrine has a way to it.** Whoever touches one sees the shortest way from the tablet,
worked out from the plan itself (`content/Aisles.kt`), so it stays right when the plan changes.
On the page of a saint a square panel comes in from the right side of the screen, over the edge
between cover and paper. It is glass tinted with the colour of the cover, and holds the rooms as
a faint plan, the way, and the number of the vitrine. It belongs to the side of the screen: a
floating box with round corners made the page worse than no plan.
This panel is final (25 December 2026, version 14 of 18): its place, shape, colours and sizes
change only when the team asks for it.
Touching it opens the museum with the same way and, where a shelf is recorded, the vitrine from
the front, its shelves lettered from the top down.

**The constellation is the website's sky on paper.** It shows who met, taught or is revered as one
with whom. First all lives are there at once, gathered around the circles they belong to. A touched
face comes into the middle as a cover before the sun, the others move to their places around it with
the threads still in their hands, and below stands what connects the two, in the website's words. So a
visitor walks from life to life, and Back walks the same way home. Each kind of bond has its own line,
and the line is shown beside its name, so nobody needs a legend.

A circle is a focus, not a filter, as on the website. Its own people stand in the light, each with a name.
Whoever they are connected with waits at the edge, small and pale, on threads as pale as they are, and comes
forward with a name while a finger rests on either end. Whoever is chosen inside the circle comes into the
middle and the circle stays; whoever is chosen at the edge leads out of it. Where nothing connects two lives
directly, the panel shows the shortest way from one to the other: a stamp for everybody on it, and one step at a
time in large words (`brief` in `relations.json`). The light goes from step to step by itself; a touched thread keeps
it, the words lead to the next step, and a stamp on the way leads to that person. The sky above becomes a little
smaller, so the way has room.

Who stands where is worked out by
the website's own code (`content/build-constellation.mts`), so somebody who is on the left there is on
the left here. Only relations and circles the website has published are in it.

**The museum is a plan, not a list.** The rooms are seen from above, as small squares
with narrow aisles, and the free paper goes around them. Beside the plan stand the map of
India and the names of the regions. A finger on a vitrine or a region brings its saints
out as covers, in the same row as on the page of places. Everybody in a vitrine is named,
but only those with a page are covers: a cover opens, a grey name does not.

**The map shows why, not where from.** A vitrine lights up the towns that decided what
stands in it. That can be the home of a teacher or a family, where a saint never lived.
Birthplaces and other connections stay out, and where nothing is decided nothing lights
up. The rule is the curators' own (`docs/museum-placement-learning-2026-11-01.md`).

**Whoever stands in the museum can be found.** The search also names those who have no page yet, and
a touch leads to their vitrine. These names come from the private plan and are only shown here.

Mahavatar Babaji sits in his cave at the top of the plan (`content/cave.png`). Figure and cave are one picture in one
light, printed in the maroon of the covers with the red sun behind him, on the sand of the map instead of the cream of
the page, so the two stand on the page as a pair. Nothing says that a touch opens his page: whoever touches him finds
out. The team asked for it and chose it on 28 December 2026. It is the only figure that is painted, after his known
portrait: all other portraits of the saints are existing pictures. Plan, towns and regions come from a private file,
`museum.json`. Without it the page and its entry do not exist. Who stands where can also
come from the website.

Inside a cover the border is nine hundredths of its width on every side.

What comes from Instagram is a **post**. "Story" is kept for the stories the website
is getting. Names of files and fields made earlier may still say it.

## How it stays fast

- One view paints everything on one canvas. There is no layout to compute while
  something moves.
- Every picture is stored in the size it is drawn in. Small faces come from one
  shared image, and a cover is printed once, off the main thread, and then moves as
  one picture.
- Pictures load on other threads, starting when a finger touches down, before it
  lifts. Until one is there, its small version stands in.
- What is dragged stays exactly under the finger. A picture that lagged behind for
  depth made the whole page feel slow, at a full 60 pictures a second.
- A thrown page glides as far on every screen. Android reckons with the pixels of a
  phone, and on a tall panel the same hand passes far fewer of them.
- When nothing moves, the screen draws less often, and at night it is off.
- Nothing is fetched while somebody waits. The network is only for the import.

On emulators with Android 7.1 and 11 the app typically needs about 0.6 ms of its
16.7 ms per picture on the main thread, and stays below 3.2 ms in nine of ten
pictures of every scene. That shows there is room, but
an emulator uses the graphics chip of the computer. Only "Measure speed" on the
real tablet says how smooth it is there.

## What it is based on

The tablets sold for this purpose are weaker than their size suggests:

| Panel | Android | Memory | Screen |
| --- | --- | --- | --- |
| [Clevertouch CL Totem 55"](https://www.bhphotovideo.com/c/product/1918594-REG/clevertouch_1290061_55_cl_totem_freestanding.html) | 11 | 2 GB | 1080 × 1920 |
| [Hikvision DS-D6055UT](https://assets.hikvision.com/prd/normal/all/doc/m000165685/DS-D6055UT-D_S_Datasheet_20250825.pdf) | 13 | 4 GB | 2160 × 3840 |

So the app was made for Android 7, 2 GB of memory and Full HD, and scales to 4K.

| Source | What it says | Here |
| --- | --- | --- |
| [Axiell, large touch screens in museums](https://www.axiell.com/blog-post/designing-for-large-touchscreen-displays) | Best between 91 and 152 cm above the floor. Above 122 cm some cannot reach. Navigation at the bottom, few gestures. | Navigation in the lower third, a tap does everything |
| [DGUV on DIN 18040](https://cdn.vbg.de/media/308e3cf25d7e4b19a36efe7c27afad8b/dld:attachment/fi_bedienelemente_barriere.pdf) | Controls at 85 cm, up to 105 cm | Height of the lower panel can be set |
| [Burmistrov 2015, touch screens in museums](https://istina.msu.ru/media/publications/book/f9b/819/11682532/Burmistrov-Touchscreen_Kiosks_in_Museums-2015.pdf) | Buttons of 20 to 30 mm | Main buttons of 55 mm and more on a 55-inch screen |
| [Potenziani et al. 2025](https://doi.org/10.1007/978-3-031-61018-9_21) | Return to the start by itself, a home button, a screen that attracts, data kept locally, no automatic updates by day | All of these |
| [Android, dedicated devices](https://developer.android.com/work/dpc/dedicated-devices/lock-task-mode) | Lock task mode keeps a device on one app | `system/Kiosk.kt` |

On a 55-inch screen one unit of the layout is 0.63 mm. If its lower edge is 55 cm
above the floor, the lower panel sits at 68 cm, the row above it at 77 cm, the sun
at 94 cm and the middle of the cover at 139 cm. Raised to its highest position, the
panel sits at 91 cm.
