/**
 * Reads the archive from its public HTML pages.
 *
 * This is the way in until /api/kiosk/content is deployed. After that,
 * `build-pack.mts --from <url>` reads the endpoint and this file can go.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  KIOSK_CONTENT_FORMAT,
  kioskDates,
  type KioskContent,
  type KioskPlace,
  type KioskSaint,
  type KioskStory,
  type KioskTradition
} from "../../lib/kiosk-content";
import { getSaintAlphabetizationKey } from "../../lib/saint-name-sort";

const USER_AGENT = "hindu-saints-kiosk-builder";
const PARALLEL_REQUESTS = 4;

export async function collectFromPages(site: string, cacheDirectory: string): Promise<KioskContent> {
  const pagesDirectory = path.join(cacheDirectory, "pages");
  await mkdir(pagesDirectory, { recursive: true });

  const sitemap = await fetchText(`${site}/sitemap.xml`);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const wanted = urls.filter((url) => /\/(saints|traditions)\/[^/]+$/.test(url)).concat(`${site}/map`, `${site}/`);
  const pages = new Map<string, Page>();
  await inParallel(wanted, PARALLEL_REQUESTS, async (url) => {
    pages.set(url, readPage(await cachedPage(site, url, pagesDirectory)));
  });

  const saints: KioskSaint[] = [];
  const stories = new Map<string, KioskStory>();
  const traditionNames = new Map<string, string>();

  for (const url of wanted.filter((candidate) => candidate.includes("/saints/"))) {
    const page = pages.get(url)!;
    const id = url.split("/").pop()!;
    const { saint, post, traditions } = readSaint(id, page);
    if (!saint) continue;
    saints.push(saint);
    traditions.forEach((tradition) => traditionNames.set(tradition.id, tradition.name));
    if (post) stories.set(post.id, { ...post, saints: [id] });
  }

  // The home page also lists recent posts that are not tied to a saint.
  for (const post of readRecentPosts(pages.get(`${site}/`)!)) {
    if (!stories.has(post.id)) stories.set(post.id, post);
  }

  const published = new Set(saints.map((saint) => saint.id));
  const traditions: KioskTradition[] = [...traditionNames]
    .map(([id, name]) => ({
      id,
      name,
      saints: saints.filter((saint) => saint.traditions.includes(id)).map((saint) => saint.id)
    }))
    .sort((left, right) => right.saints.length - left.saints.length || left.name.localeCompare(right.name));

  const content = {
    format: KIOSK_CONTENT_FORMAT,
    site,
    saints: saints
      .map((saint) => ({ ...saint, related: saint.related.filter(({ id }) => published.has(id)) }))
      .sort((left, right) => left.sortName.localeCompare(right.sortName, "en", { sensitivity: "base" })),
    traditions,
    places: readPlaces(pages.get(`${site}/map`)!, published),
    stories: [...stories.values()].sort((left, right) => (right.postedAt ?? "").localeCompare(left.postedAt ?? ""))
  } as const;

  return { ...content, version: createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 16) };
}

type Page = { html: string; data: string };

/** Splits a page into its markup and the serialized component data Next.js embeds in it. */
function readPage(source: string): Page {
  const chunks = [...source.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g)];
  return {
    html: source.split("<script>self.__next_f")[0],
    data: chunks.map((chunk) => JSON.parse(`"${chunk[1]}"`) as string).join("")
  };
}

function readSaint(id: string, page: Page) {
  const name = textOf(page.html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1]);
  if (!name) return { saint: undefined, post: undefined, traditions: [] };

  const facts = new Map(
    [...page.html.matchAll(/<div class="fact"><strong>(.*?)<\/strong><div class="fact__value">(.*?)<\/div><\/div>/g)]
      .map((match) => [textOf(match[1]), match[2]])
  );
  const born = yearOf(textOf(facts.get("Birth date")));
  const samadhi = yearOf(textOf(facts.get("Samadhi date")));
  const links = (label: string, kind: string) =>
    [...(facts.get(label) ?? "").matchAll(new RegExp(`href="/${kind}/([^"]+)"[^>]*>(.*?)</a>`, "g"))]
      .map((match) => ({ id: match[1], name: textOf(match[2]) }));
  const traditions = [...links("Tradition", "traditions"), ...links("Traditions", "traditions")];
  const portrait = (readJson(page.data, /"images":(\[)/) as PageImage[] | undefined)?.[0];
  const post = readJson(page.data, /"latestPost":(\{)/) as PagePost | undefined;
  const about = readJson(page.data, /"variant":"editorial","children":(")/) as string | undefined;

  const saint: KioskSaint = {
    id,
    name,
    sortName: getSaintAlphabetizationKey(name),
    ...optional("dates", kioskDates(textOf(facts.get("Era")), born, samadhi)),
    ...optional("born", born),
    ...optional("samadhi", samadhi),
    ...optional("about", resolveText(page.data, about)?.trim() || undefined),
    ...optional("portrait", portrait ? {
      src: portrait.url,
      ...optional("focus", portrait.focalPoint)
    } : undefined),
    places: links("Places", "places"),
    traditions: traditions.map((tradition) => tradition.id),
    related: readRelated(page.html)
  };

  return { saint, post: post ? toStory(page.data, post) : undefined, traditions };
}

function readRelated(html: string) {
  const start = html.indexOf("<h2>Related Saints</h2>");
  if (start < 0) return [];
  const section = html.slice(start, html.indexOf("</section>", start));
  return [...section.matchAll(/<article[\s\S]*?<\/article>/g)].flatMap(([card]) => {
    const id = card.match(/href="\/saints\/([a-z0-9-]+)"/)?.[1];
    if (!id) return [];
    const label = textOf(card.match(/saint-card__(?:image-)?tag[^>]*>([^<]+)</)?.[1]);
    return [{ id, ...optional("as", label || undefined) }];
  });
}

type PageImage = { url: string; focalPoint?: { x: number; y: number } };
type PagePost = {
  url: string;
  type?: string;
  caption?: string;
  imageUrls?: string[];
  carouselImageUrls?: string[];
  thumbnailUrl?: string;
  postedAt?: string;
  saint?: { slug: string };
};

function readRecentPosts(page: Page): KioskStory[] {
  const previews = (readJson(page.data, /"previews":(\[)/) as PagePost[] | undefined) ?? [];
  return previews.flatMap((preview) => {
    const story = toStory(page.data, preview);
    return story ? [{ ...story, saints: preview.saint ? [preview.saint.slug] : [] }] : [];
  });
}

function toStory(data: string, post: PagePost): KioskStory | undefined {
  const id = post.url.match(/instagram\.com\/(?:p|reel)\/([\w-]+)/)?.[1];
  const slides = (post.carouselImageUrls ?? post.imageUrls ?? []).filter((url) => url.startsWith("/media/"));
  if (!id || slides.length === 0) return undefined;
  return {
    id,
    url: post.url,
    ...optional("postedAt", post.postedAt),
    ...optional("caption", resolveText(data, post.caption)?.trim() || undefined),
    slides,
    saints: []
  };
}

function readPlaces(page: Page, published: Set<string>): KioskPlace[] {
  type Point = {
    slug: string; name: string; placeScope: "state" | "place"; latitude: number; longitude: number;
    saints: Array<{ slug: string }>;
  };
  const points = (readJson(page.data, /"points":(\[)/) as Point[] | undefined) ?? [];
  return points.map((point) => ({
    id: point.slug,
    name: point.name,
    scope: point.placeScope,
    latitude: point.latitude,
    longitude: point.longitude,
    saints: point.saints.map((saint) => saint.slug).filter((id) => published.has(id))
  }));
}

function yearOf(value: string) {
  const year = value.match(/\b([1-9]\d{2}|1\d{3}|20\d{2})\b/)?.[1];
  return year ? Number(year) * (/\bB\.?C/i.test(value) ? -1 : 1) : undefined;
}

/** Long strings are stored once and referenced as "$1b"; the row reads "1b:T<hex byte length>,<text>". */
function resolveText(data: string, value: string | undefined): string | undefined {
  const row = value?.match(/^\$([0-9a-f]+)$/)?.[1];
  if (!row) return value;
  const match = data.match(new RegExp(`(?:^|\\n|[^0-9a-f])${row}:T([0-9a-f]+),`));
  if (!match) return undefined;
  const text = Buffer.from(data.slice(match.index! + match[0].length), "utf8");
  return text.subarray(0, Number.parseInt(match[1], 16)).toString("utf8");
}

/** Parses the JSON value that starts at the pattern's first group. */
function readJson(data: string, pattern: RegExp): unknown {
  const match = pattern.exec(data);
  if (!match) return undefined;
  const start = match.index + match[0].length - match[1].length;
  let depth = 0;
  let inString = false;
  for (let index = start; index < data.length; index += 1) {
    const character = data[index];
    if (inString) {
      if (character === "\\") index += 1;
      else if (character === "\"") {
        inString = false;
        if (depth === 0) return JSON.parse(data.slice(start, index + 1));
      }
    } else if (character === "\"") inString = true;
    else if (character === "{" || character === "[") depth += 1;
    else if (character === "}" || character === "]") {
      depth -= 1;
      if (depth === 0) return JSON.parse(data.slice(start, index + 1));
    }
  }
  return undefined;
}

function textOf(html: string | undefined) {
  return (html ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function optional<Key extends string, Value>(key: Key, value: Value | undefined) {
  return (value === undefined ? {} : { [key]: value }) as { [K in Key]?: Value };
}

async function cachedPage(site: string, url: string, directory: string) {
  const name = url.slice(site.length).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "home";
  const file = path.join(directory, `${name}.html`);
  const cached = await readFile(file, "utf8").catch(() => "");
  if (cached) return cached;
  const text = await fetchText(url);
  await writeFile(file, text);
  return text;
}

async function fetchText(url: string) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

export async function inParallel<Item>(items: Item[], limit: number, run: (item: Item, index: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      await run(items[index], index);
    }
  }));
}
