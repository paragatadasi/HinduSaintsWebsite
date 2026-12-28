# Entrance screen

An Android app for the tall touch screen at the entrance of the Hindu Saints
Museum. It shows the public archive of this website: saints, traditions, places
and the `@hindu_saints` posts. Who stands in which
vitrine is shown on this screen only, never on the website.

Everything is stored on the tablet, so nothing waits for the network. The app
asks the website for changes every ten minutes and fetches only what is new.

## Try it

Install Node and [Android Studio](https://developer.android.com/studio), and open
Android Studio once so that it finishes its setup. Then, in this repository on `main`:

```sh
npm run kiosk
```

This builds the app from source and opens it on a virtual tablet as tall as the
one in the museum. The mouse is your finger. The first time it also collects the
saints and pictures from the public website, about 600 MB, which takes several
minutes.

Leave it running: a saved file is on the screen moments later, and so is
everything others push. [AGENTS.md](AGENTS.md) says how to work on it together.

| Command | What it does |
| --- | --- |
| `npm run kiosk -- --fresh` | Reads the website again first. |
| `npm run kiosk -- --once` | Builds and starts, and does not follow. |
| `npm run kiosk -- open saint <slug>` | Goes straight to a saint. `open post <shortcode>` goes to a post. |
| `npm run kiosk -- shot` | Saves a picture of the screen. |
| `npm run kiosk -- --device <serial>` | Uses a connected phone or tablet instead. |

On a phone everything looks small: the app is drawn for a 55-inch screen.

## Put it on the tablet

The tablet needs Android 7 or newer, 2 GB of free space, **no Google or other
account** and no other kiosk app that controls it. Otherwise Android refuses to
lock the tablet to this app.

1. Turn on USB debugging: Settings, About tablet, tap "Build number" seven
   times, then Developer options, USB debugging.
2. Connect it to a computer over USB, or run `adb connect <address>`.
3. Build the app with the whole archive ([Build it](#build-it)) and run
   `kiosk/install.sh kiosk/app/build/outputs/apk/release/app-release.apk`.
4. On the screen, hold the lower left corner for three seconds and choose a PIN.
   Do this right away: until then, anybody who finds the corner can choose it.
5. Press "Measure speed" and note the result.

The script prints what kind of tablet it is, installs the app, locks the tablet
to it and restarts it. From then on the app opens by itself, comes back after a
crash, and Home and Back do not leave it. Run the script again to update the
app; settings and content stay.

If the tablet cannot be locked, the app still runs full screen. Turn on "Open by
itself after a restart" in the staff panel, press Home, and choose Saints of India.

## Staff panel

Hold the lower left corner for three seconds and enter the PIN.

| Setting | What it does |
| --- | --- |
| Import new data now | Fetches what changed on the website right away, also while the screen is in use. |
| Import new data automatically | Asks every ten minutes. When it is off, the screen shows what it has. |
| Website | Where the content comes from. |
| Museum key | Lets the screen ask the website who stands in which vitrine. The same as `KIOSK_MUSEUM_KEY` there. |
| Start over after | How long nobody touches the screen before it asks "Still looking?" and then rests. |
| Height of the lower panel | Raise it when the screen stands low, so nobody has to bend down. |
| Sound of reels | Off plays them silently. How loud they are is set in Android's settings. |
| Off at night | The screen turns off at 23:00 and on again at 5:30, German time. Both can be changed in half hours. |
| Measure speed | Walks through the busiest scenes and says how smooth they were. |
| Android settings | Leaves the app until somebody presses Home. |
| Unlock this tablet for other uses | Gives the tablet back. The app can then be removed. Locking it again needs the script. |

For the night, set a screen timeout in Android's own settings (Display, 30 minutes or less). The app
keeps the screen on by day whatever that says. With "Never", the screen turns black at night but its
light may stay on.

If the PIN is forgotten, connect the tablet to the computer again and run the
line below. The panel then asks for a new PIN.

```sh
adb shell am broadcast -n org.hindusaints.kiosk/.system.ForgetPin
```

A new computer must first be allowed on the tablet's screen, and the locked
screen may not show that question. Keep the computer that installed the app, or
connect the new one while Android's settings are open.

## How content reaches it

- `GET /api/kiosk/content` on the website gives everything the screen shows, as
  one document. The contract is `lib/kiosk-content.ts`. It is public and
  read-only, and holds published content only, like the pages it mirrors.
- The app stores that document and the pictures it lacks, cut to the sizes it
  draws. The document is written last, so an import that breaks off changes
  nothing and the next one carries on.
- The films of reels come last, newest first, and need about 10 to 40 MB each. Until
  a film is there, and when the tablet is full, the reel shows its still.
- New content appears when the screen rests, never in front of a visitor.
- The plan of the rooms, `museum.json`, is private and not in this repository. Get it from
  the team and put it into `kiosk/app/src/pack/assets/pack`. Without it the app has no
  museum page and no vitrines.
- Posts that only the museum shows stand in `museum-only.json` beside it, written like the posts of
  `reels.json`. It is private too, and so are its pictures. Neither may reach the website or this repository.
- `GET /api/kiosk/museum` says who has moved since. It answers only with the museum key.
- Two files in `app/src/main/assets` complete what the website says. `traditions.json` names members it
  does not tag yet, with a reason for each, and traditions that belong to another one (`same`). A line can go
  once the website says the same. `constellation.json` holds who is connected with whom. After a change of
  `relations.json` or `circles.json` in `web/content/editorial`, or of the saints, make it again:
  `npx tsx --tsconfig web/tsconfig.json kiosk/content/build-constellation.mts`.
- Reels the website already shows but does not hand out yet are read from its stories by
  `content/reels.ts` and come with the pack.
- A build made with `-Ppack` carries the whole archive, so the first start needs
  no network either.

The website must be deployed with the endpoint before the import can work. Until
then the screen shows the archive that came with the app.

## Build it

This is the version for the museum. To try or change the app, `npm run kiosk` is enough.

Needs JDK 21 and the Android SDK (`ANDROID_HOME`), and Node for the pack.

```sh
npx tsx kiosk/content/build-pack.mts   # the archive, about 600 MB, into app/src/pack
cd kiosk
./gradlew :app:testDebugUnitTest       # no device needed
./gradlew :app:assembleRelease -Ppack  # app/build/outputs/apk/release/app-release.apk
```

The last line stops when the archive, the museum plan or the project's key is missing.
`-Ptrial` allows the key of this computer, for a test that never reaches the museum.

The pack builder finds faces with macOS. On another system it uses the focal
points set on the website, and `face-corrections.json` for the portraits where
nobody or the wrong person was found.

**Sign it with the project's own key before it goes into the museum.** Android
only installs an update that is signed with the same key as the version on the
tablet. Without `kiosk/signing.properties` the key of the computer that built it
is used, and is easily lost. Create a key once and keep it with its password in
a safe place, not in this repository:

```sh
keytool -genkeypair -keystore entrance.keystore -alias entrance -keyalg RSA -keysize 4096 -validity 10000
```

```properties
# kiosk/signing.properties
file=/path/to/entrance.keystore
alias=entrance
password=…
```

For development, a debug build reads content from a website on this computer:
`adb shell am start -n org.hindusaints.kiosk/.MainActivity --es server http://10.0.2.2:3000`.
It also opens a scene directly with `--es saint <slug>` or `--es post <shortcode>`.
To see what a change does to every cover, let a debug build write them all to
`files/covers`: `adb shell am broadcast -n org.hindusaints.kiosk/.PrintCovers`.

## On a slow tablet

"Measure speed" says how it does. Around 60 pictures a second with few late ones
is as good as the panel can show.

A 4K panel has four times the pixels to fill, often with the same small graphics
chip. If it is not smooth, let Android draw at Full HD and the panel scale it up:

```sh
adb shell wm size 1080x1920   # "wm size reset" undoes it
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `app/…/core` | The clock and movements, touch, text, colours |
| `app/…/stage` | The one view that paints everything, the lower panel, the visitor's path |
| `app/…/gallery` | The resting screen, the covers at home and the ways to explore |
| `app/…/scene` | A saint, a post, the shelf of posts |
| `app/…/content` | The archive, search, and the import |
| `app/…/image` | Loading and cutting pictures, printing covers |
| `app/…/system` | Settings, the lock, starting after a restart or a crash |
| `app/…/staff` | The staff panel |
| `app/src/main/res/values-*/words.xml` | What visitors read, one file for each language. A new language needs a file and a line in `core/Words.kt` |
| `content` | Scripts that build the pack and the artwork |

[DESIGN.md](DESIGN.md) explains why it looks and works as it does.
