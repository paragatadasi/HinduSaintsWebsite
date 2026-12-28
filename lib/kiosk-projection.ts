import { createHash } from "node:crypto";
import { mainLocalities } from "@/lib/key-locality-domain";
import {
  KIOSK_CONTENT_FORMAT,
  kioskDates,
  type KioskContent,
  type KioskImage,
  type KioskPlace,
  type KioskSaint,
  type KioskStory,
  type KioskTradition
} from "@/lib/kiosk-content";
import type { RelationshipType } from "@/lib/generated/prisma/client";
import { formatSaintDate, formatSaintEraLabel } from "@/lib/public-date-format";
import { getPublicTraditionPresentation } from "@/lib/public-tradition-visibility";
import { getSaintAlphabetizationKey } from "@/lib/saint-name-sort";

/** What the queries in kiosk-data.ts select. Rows must already be limited to published records. */
export type KioskRows = {
  saints: KioskSaintRow[];
  traditions: Array<{ slug: string; name: string; status: string; shortDescription: string | null }>;
  relationships: Array<{ fromSaintId: string; toSaintId: string; relationshipType: RelationshipType }>;
  places: Array<{
    slug: string;
    name: string;
    placeScope: "state" | "place";
    latitude: number;
    longitude: number;
    saints: Array<{ slug: string }>;
  }>;
  stories: Array<{
    url: string;
    shortcode: string | null;
    postedAt: string | null;
    caption: string | null;
    slides: string[];
    video?: string | null;
    saintSlugs: string[];
  }>;
};

type ImageRow = { url: string; focalX: number; focalY: number };

export type KioskSaintRow = {
  id: string;
  slug: string;
  displayName: string;
  shortDescription: string | null;
  biographySummary: string | null;
  eraLabel: string | null;
  birthDateRaw: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
  birthDatePrecision: string | null;
  samadhiDateRaw: string | null;
  samadhiYear: number | null;
  samadhiMonth: number | null;
  samadhiDay: number | null;
  samadhiDatePrecision: string | null;
  primaryImage: ImageRow | null;
  galleryImages: Array<{ mediaAsset: ImageRow }>;
  places: Array<{ keyLocalityOrder: number | null; place: { slug: string; name: string } }>;
  traditions: Array<{ tradition: { slug: string } }>;
};

export type RelationshipWording = {
  label: (type: RelationshipType) => string;
  reciprocal: (type: RelationshipType) => RelationshipType;
};

/** Turns published rows into what the entrance screen stores. Pure, so the rules can be tested without a database. */
export function projectKioskContent(rows: KioskRows, site: string, wording: RelationshipWording): KioskContent {
  const slugById = new Map(rows.saints.map((saint) => [saint.id, saint.slug]));
  const published = new Set(slugById.values());
  const visibleTraditions = rows.traditions.filter(({ status }) => getPublicTraditionPresentation(status));
  const traditionSlugs = new Set(visibleTraditions.map(({ slug }) => slug));

  const saints = rows.saints
    .map((saint) => toSaint(saint, traditionSlugs, relationsOf(saint.id, rows.relationships, slugById, wording)))
    .sort((left, right) => (
      left.sortName.localeCompare(right.sortName, "en", { sensitivity: "base" }) || left.id.localeCompare(right.id)
    ));

  const traditions = visibleTraditions
    .map((tradition): KioskTradition => ({
      id: tradition.slug,
      name: tradition.name,
      // A tradition still in draft or review shows its name only.
      ...present("about", getPublicTraditionPresentation(tradition.status) === "published" ? clean(tradition.shortDescription) : undefined),
      saints: saints.filter((saint) => saint.traditions.includes(tradition.slug)).map(({ id }) => id)
    }))
    .filter((tradition) => tradition.saints.length > 0)
    .sort((left, right) => right.saints.length - left.saints.length || left.name.localeCompare(right.name));

  const content = {
    format: KIOSK_CONTENT_FORMAT,
    site,
    saints,
    traditions,
    places: rows.places.flatMap((place) => toPlace(place, published)),
    stories: toStories(rows.stories, published)
  } as const;

  return { ...content, version: createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 16) };
}

function toSaint(saint: KioskSaintRow, traditionSlugs: Set<string>, related: KioskSaint["related"]): KioskSaint {
  const birthDate = formatSaintDate({
    raw: saint.birthDateRaw,
    year: saint.birthYear,
    month: saint.birthMonth,
    day: saint.birthDay,
    precision: saint.birthDatePrecision
  });
  const samadhiDate = formatSaintDate({
    raw: saint.samadhiDateRaw,
    year: saint.samadhiYear,
    month: saint.samadhiMonth,
    day: saint.samadhiDay,
    precision: saint.samadhiDatePrecision
  });
  const born = yearOf(birthDate, saint.birthYear);
  const samadhi = yearOf(samadhiDate, saint.samadhiYear);
  const uncertain = { born: isApproximate(birthDate), samadhi: isApproximate(samadhiDate) };
  const places = new Map(mainLocalities(saint.places).map(({ place }) => [place.slug, place.name]));

  return {
    id: saint.slug,
    name: saint.displayName,
    sortName: getSaintAlphabetizationKey(saint.displayName),
    ...present("dates", kioskDates(saint.eraLabel ? formatSaintEraLabel(saint.eraLabel) : undefined, born, samadhi, uncertain)),
    ...present("born", born),
    ...present("samadhi", samadhi),
    ...present("about", clean(saint.shortDescription ?? saint.biographySummary)),
    ...present("portrait", toImage(saint.primaryImage ?? saint.galleryImages[0]?.mediaAsset)),
    places: [...places].map(([id, name]) => ({ id, name })),
    traditions: [...new Set(saint.traditions.map(({ tradition }) => tradition.slug))].filter((slug) => traditionSlugs.has(slug)),
    related
  };
}

/** The same order as the saint page: guru, family, disciples, then everyone else. */
function relationsOf(
  saintId: string,
  relationships: KioskRows["relationships"],
  slugById: Map<string, string>,
  wording: RelationshipWording
): KioskSaint["related"] {
  const closest = new Map<string, RelationshipType>();
  const consider = (otherId: string, type: RelationshipType) => {
    const slug = slugById.get(otherId);
    if (!slug || otherId === saintId) return;
    const current = closest.get(slug);
    if (!current || closeness(type) < closeness(current)) closest.set(slug, type);
  };

  for (const { fromSaintId, relationshipType, toSaintId } of relationships) {
    if (fromSaintId === saintId) consider(toSaintId, relationshipType);
  }
  for (const { fromSaintId, relationshipType, toSaintId } of relationships) {
    if (toSaintId === saintId) consider(fromSaintId, wording.reciprocal(relationshipType));
  }

  return [...closest]
    .sort(([leftSlug, left], [rightSlug, right]) => closeness(left) - closeness(right) || leftSlug.localeCompare(rightSlug))
    .map(([id, type]) => ({ id, ...present("as", type === "untyped" ? undefined : wording.label(type)) }));
}

const FAMILY = new Set<RelationshipType>([
  "family", "parent", "child", "father", "mother", "son", "daughter", "husband", "wife", "partner"
]);

function closeness(type: RelationshipType) {
  if (type === "guru") return 0;
  if (FAMILY.has(type)) return 1;
  return type === "disciple" ? 2 : 3;
}

function toPlace(place: KioskRows["places"][number], published: Set<string>): KioskPlace[] {
  const saints = place.saints.map(({ slug }) => slug).filter((slug) => published.has(slug));
  if (saints.length === 0) return [];
  return [{
    id: place.slug,
    name: place.name,
    scope: place.placeScope,
    latitude: place.latitude,
    longitude: place.longitude,
    saints
  }];
}

function toStories(rows: KioskRows["stories"], published: Set<string>): KioskStory[] {
  const stories = new Map<string, KioskStory>();

  for (const row of rows) {
    const id = row.shortcode?.trim() || row.url.match(/instagram\.com\/(?:p|reel)\/([\w-]+)/i)?.[1];
    // The tablet keeps its own copies, so only images this site stores can be shown.
    const slides = row.slides.filter(isStoredMedia);
    if (!id || slides.length === 0 || stories.has(id)) continue;

    stories.set(id, {
      id,
      url: row.url,
      ...present("postedAt", row.postedAt ?? undefined),
      ...present("caption", clean(row.caption)),
      slides,
      ...present("video", row.video && isStoredMedia(row.video) ? row.video : undefined),
      saints: [...new Set(row.saintSlugs)].filter((slug) => published.has(slug))
    });
  }

  return [...stories.values()].sort((left, right) => (
    (right.postedAt ?? "").localeCompare(left.postedAt ?? "") || left.id.localeCompare(right.id)
  ));
}

function toImage(image: ImageRow | undefined): KioskImage | undefined {
  if (!image || !isStoredMedia(image.url)) return undefined;
  return { src: image.url, focus: { x: image.focalX, y: image.focalY } };
}

/** Uploads live under /media/, or on the public media host when object storage is used. Placeholders and Instagram's expiring links do not count. */
function isStoredMedia(url: string) {
  if (url.startsWith("/media/")) return !url.includes("..");
  return /^https:\/\//i.test(url) && !/(^|\.)(cdninstagram\.com|fbcdn\.net)$/i.test(hostOf(url));
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** The year a visitor would read in the date. Years before the common era are negative. */
function yearOf(date: string | undefined, stored: number | null) {
  const written = date?.match(/\b([1-9]\d{2}|1\d{3}|20\d{2})\b/)?.[1];
  const year = written ? Number(written) : stored ?? undefined;
  if (!year) return undefined;
  return year > 0 && /\bB\.?\s?C/i.test(date ?? "") ? -year : year;
}

function isApproximate(date: string | undefined) {
  return /^c\.\s/.test(date ?? "");
}

function clean(value: string | null | undefined) {
  return value?.trim() || undefined;
}

function present<Key extends string, Value>(key: Key, value: Value | undefined) {
  return (value === undefined ? {} : { [key]: value }) as { [K in Key]?: Value };
}
