# Hindu Saints, the new website

A place to meet the saints of India: 250 lives, the places and traditions that hold them, and the stories people still
tell about them. It is built from the design study of December 2026 (`saints-testing`), from scratch, on
[Next.js](https://nextjs.org) 16 and React 19.

```sh
npm install
npm run dev      # http://localhost:3100
npm run check    # types, lint, design, content and tests

npm run content:pictures   # once, if the network is slow: keeps the archive's 3,600 pictures on this computer
```

| Read | For |
| --- | --- |
| [AGENTS.md](AGENTS.md) | How to work here, for people and for agents |
| [docs/design-system.md](docs/design-system.md) | The look, its rules, and which component does what. Live at `/design` |
| [docs/profile.md](docs/profile.md) | What a saint's profile is made of, what happens when something is missing, and what makes it full |
| [docs/decisions.md](docs/decisions.md) | What the team has settled, what is open and where to change it |
| [docs/to-review.md](docs/to-review.md) | What editors, the designer and Legal still have to look at |
| [docs/going-live.md](docs/going-live.md) | How it takes over hindusaints.org beside the CMS, step by step |
| [docs/running.md](docs/running.md) | What it needs for many visitors, slow networks and old phones |
| [content/README.md](content/README.md) | Writing for the site |

## Two stages

| | `live` | `preview` |
| --- | --- | --- |
| Shows | what is published | drafts too, each with a mark |
| Who | everybody | whoever has the password |
| Search engines | welcome | shut out |
| Default of | `npm run build` | `npm run dev` |

The stage is fixed when the site is built: `SITE_STAGE=preview npm run build`. A preview needs `PREVIEW_PASSWORD` when it
runs, and stays closed for everybody without one. All settings stand in [.env.example](.env.example).

## Where the content comes from

`content/archive/` is a copy of what hindusaints.org publishes, made by `npm run content:pull`. `content/editorial/` is
new writing. When this site has a database one day, only `lib/library/` changes: pages ask it questions and never see where
the answers come from.
