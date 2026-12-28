# Working on the entrance app

Several agents and people work on this app, on different computers. The branch `main`
is the only thing they share: nobody passes around built apps, every computer builds
from source.

## The loop

Work on `main`, together with the website. Pushing `main` does not change the live website:
only a release to `deploy` does, and that needs a request.

1. Run `npm run kiosk` and leave it running. It builds the app, starts it on a
   virtual tablet, and rebuilds when a file is saved or somebody pushes. Agents
   without a screen add `-- --no-window`.
2. Make one small change and look at it: `npm run kiosk -- open saint <slug>`,
   then `npm run kiosk -- shot`, and read the picture.
3. Run `./gradlew :app:testDebugUnitTest` in `kiosk/`.
4. Commit only your own files, `git pull --rebase`, `git push`. The others see it
   on their screens within half a minute.

Push small and often, and only what builds. Never force-push. If two changes
disagree, keep the newer one, say so in the commit, and let people decide.
Something big or uncertain goes on its own `codex/kiosk-<topic>` branch first.

## Feedback

People say what they notice, and their agent either fixes it right away or writes
it down as a GitHub issue titled "Entrance screen: …". Say what was seen, what was
expected, the commit, and the `open` line that leads there. Look through the open
ones when you start: `gh issue list --search "Entrance screen in:title"`.
A commit that says `Fixes #12` closes the issue when it is pushed.

The repository is public. No museum, room or relic details, nothing about private
people, and no passwords, neither in code nor in issues or pictures.

## Before changing how it looks or moves

Read [DESIGN.md](DESIGN.md), and `docs/design/exchange/` for what the website's
agent is doing. Only existing pictures of the saints are used: cropped, toned or
faded, never generated, altered or cut out.
The nine mosaics of the resting screen, which the team chose, are the one exception:
there the figure stands on paper instead of its own background. The other is the painted picture
of Babaji in the cave, which the team asked for and chose.

The design is locked since 25 December 2026. Fix problems; new ideas need the team's yes.
