# Running it for many people

What the site needs when 1,000 people come in a day instead of 100, and most of them from India: often with an older phone,
sometimes with a slow network. Measured on 27 December 2026 with a build of the public version on one computer.

## What one visit costs

Five pages on a phone (Home, a saint, his connections, a story, a place): 255 requests and 2.9 MB, more than half of it
pictures. So 1,000 visitors a day are about 255,000 requests: 3 a second on average, about 11 in the busiest hour, and 90 GB a
month. A film adds 2 to 17 MB for whoever starts one.

One `next start` answered 3,700 to 4,200 requests a second, and 95 of 100 of them within 0.1 s while 20 people loaded
everything at once. With 100 at once it was 0.3 s. It used three processor cores and at most 1 GB of memory. **So the server
is not the limit, not even on the day a post goes around.** The way is: from India to a server in Germany and back it takes
about 0.13 s, for every question a page asks.

## What helps, in this order

1. **A delivery network with places in India** in front of the server. Still to do. Every page is built beforehand and says so
   (`s-maxage`), and scripts, styles and pictures may be kept anyway. Its key has to include the whole address with `_rsc`, and
   for `/_next/image` the header `Accept` (AVIF or WebP). WhatsApp and others ask there without it for the picture of a link, and
   have to get a JPEG (`lib/share.ts`). Empty it after every deployment. `/encounter` and `/api/` are never
   kept. The guide of this version of Next.js: `node_modules/next/dist/docs/app/guides/cdn-caching.md`.
2. **Keep `.next/cache/images`** from one deployment to the next, on a volume of its own. It is so since the launch. The server makes a size of a picture
   when somebody asks for it the first time. The 64 pictures of the visit above took 10 seconds of processor time together,
   and the slowest a third of a second. Later all of them come at once.
3. **Ask for the best-known pages once after a deployment**, before visitors do.
4. **Smaller films.** Done on 28 December 2026: six of them lie in `public/films/` as lighter copies that look the same, and
   five that needed a faster line than 1 Mbit/s now need 0.7 to 1.3. A new one: `libx264`, `-crf 27`, `-maxrate 1200k`, the
   sound copied, `+faststart`.

## What the site does by itself

- **Whoever has little data or a slow network gets less.** Chrome says so (`savesData()` in `lib/design/saves-data.ts`): then no
  page is fetched ahead, and the painted landscapes come smaller. Home needs 1.2 instead of 1.9 MB to its very end, a profile
  279 instead of 453 KB, the page of the experiences 0.6 instead of 1.2 MB (half of that are the pictures for the ways in).
  Safari and Firefox say nothing about it, so they always get everything.
- **The search in the header asks the server once.** One file with all names comes when somebody reaches for the sign: 18 KB for
  whoever saves data, 36 KB with the small pictures' addresses for everybody else. No letter after that costs anything.
- **Words come first.** On a phone for little money (1.6 Mbit/s, 0.3 s of delay) they are there after 1.6 s, on one of 2017 with
  a very bad line (0.4 Mbit/s) after about 5.
- **Old browsers.** Android 7 and iOS 16.4 see the site as it is meant. On Windows 7 and Android 6 every page opens and can be
  read. About 1 % of the visits in India come from browsers that are older than some of the newest parts of our style sheets.

## To measure again

Not with `next dev`: it loads nothing ahead and makes everything anew. Build, start with `npm start`, and compare the old and
the new build in turns, because a busy computer changes every number.
