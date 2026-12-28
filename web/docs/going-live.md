# Going live

How this site takes over hindusaints.org while the app with the CMS, in the root of this repository, stays at the same address.
Tried on one computer on 28 December 2026, with both behind one web server and an empty database: the pages, signing in, saving,
the pictures, a note on its way from the form into the inbox, and `npm run content:pull` all worked. Then the whole release was
rehearsed with both as containers and the server's own script: every address of the old sitemap still works, nobody saw an error
while an update came, and the way back worked. Names and addresses of the server, and keys, do not belong here: the repository is
public.

## How the two stand beside each other

The web server in front looks at the path. `/admin`, `/api/`, `/media/` and a few others go to the app with the CMS, and every
other path comes here. The whole list is in `docs/deployment.md` of the root, "Beside the new website". So the CMS, its sign-in,
the kiosk and links to old pictures stay as they are, and nothing needs a new address. The old pages can still be read below
`/archive`, for whoever wants to compare. Their links, and their search, lead to the pages here.

## The steps

Before the day. Visitors notice nothing of this:

1. **Release the app with the CMS** from the branch `codex/feedback-inbox`. It brings the inbox for the form of this site, counts
   its pages, and keeps its own scripts out of our way. There is no migration. One variable is new: `FEEDBACK_INBOX_KEY`.
2. **Build and start this site** beside it (`Dockerfile`), with `FEEDBACK_URL` when it is built, and `FEEDBACK_URL` and
   `FEEDBACK_KEY` when it starts ([.env.example](../.env.example)). It needs about 1 GB of memory, 1.6 GB of disk for each version
   that is kept, a volume for `.next/cache/images`, and no database. From inside it has to reach hindusaints.org, its own address:
   the archive's pictures come from there. `/robots.txt` tells whether it is up. Building took 7 minutes with four processors and
   at most 1.9 GB of memory, so a release needs more time than one of the other app alone. It takes half of the processors.

On the day:

3. **Give the web server the list of paths,** and let it wait some seconds for either app before it answers with an error. Then
   nobody notices that a release restarts one of them.
4. **Look:** Home, a saint, a story, a film and the map. Sign in to the CMS and save something. Start the kiosk. Send a note, find it
   in the inbox and archive it.
5. **The way back** is the web server as it was before. Nothing has to be undone in the database.

Afterwards:

6. **A delivery network with places in India** ([running.md](running.md)). The web server has to trust whatever stands in front of
   it. Otherwise everybody has the same address for it, and the limit of five notes in ten minutes (`lib/feedback/limit.ts`)
   counts many visitors as one.
7. **What editors change in the CMS** comes here with `npm run content:pull`, a commit and a new build: when somebody asks for it,
   or every night by itself. That is so until the two admins come together.

What has to be answered before is under "Open" in [decisions.md](decisions.md).
