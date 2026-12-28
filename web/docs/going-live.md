# Live beside the CMS

This site took over the public pages of hindusaints.org on 28 December 2026. The app with the CMS, in the root of this
repository, stays at the same address. Names and addresses of the server, and keys, do not belong here: the repository is public.

## How the two stand beside each other

The web server in front looks at the path. `/admin`, `/api/`, `/media/` and a few others go to the app with the CMS, and every
other path comes here. The whole list is in `docs/deployment.md` of the root, "Beside the new website". The old pages can still
be read below `/archive`, for whoever wants to compare. Their links, and their search, lead to the pages here.

## How a change gets there

1. **Into `main`, and `main` into `deploy`** (the root's `AGENTS.md`, "Deployment workflow"). A push to `deploy` builds both apps on
   the server. It restarts the app with the CMS every time, and this one when something in `web/` has changed. The web server
   waits some seconds for either, so nobody sees an error.
2. **What editors change in the CMS** comes here with `npm run content:pull`, a commit and a release: when somebody asks for it, or
   every night once that is set up. That is so until the two admins come together.
3. **Once after every New Year** it has to be built again: the year in the footer is fixed then.

## What it needs

- `FEEDBACK_URL` when it is built, and `FEEDBACK_URL` and `FEEDBACK_KEY` when it starts ([.env.example](../.env.example)). The app with
  the CMS has the same key as `FEEDBACK_INBOX_KEY`.
- About 1 GB of memory, 1.6 GB of disk for each version that is kept, and no database. Building takes half of the processors: with
  four of them it took 7 minutes and at most 1.9 GB of memory.
- A volume for `.next/cache/images`. It keeps the pictures in the sizes somebody has asked for from one release to the next.
- From inside it has to reach hindusaints.org, its own address: the archive's pictures come from there.
- `/robots.txt` tells whether it is up.

## The way back

The web server as it was before. Nothing has to be undone in the database, and the app with the CMS still has all its old pages.

## Still to do

- **A delivery network with places in India** ([running.md](running.md)). The web server has to trust whatever stands in front of
  it. Otherwise everybody has the same address for it, and the limit of five notes in ten minutes (`lib/feedback/limit.ts`)
  counts many visitors as one.
