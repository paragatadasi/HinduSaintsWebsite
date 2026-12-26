/**
 * The ways into something that is not a text, for the pages of saints, places and traditions: a room to sit in with a
 * saint, a pilgrimage, one of its stops, the pond. One of them stands large, the others are a list beside it. Where
 * there is none that belongs to exactly this saint, place or tradition, there are no doors at all.
 */
import type { Route } from "next";
import { placeOf } from "@/lib/design/sitting";
import { plain } from "@/lib/design/titles";
import type { Around, Door, Doors, PaintedDoor, Pilgrimage, Saint } from "./records";
import type { Picture, Words } from "./schema";

/** A saint, with what waits in their room. */
export type Host = Pick<Saint, "slug" | "shortName" | "portrait"> & {
  words: Words[];
  invitation?: string;
  /** Known only where somebody has written "His life" or "Her life". */
  whose?: "his" | "her";
  /** Whether a thread leads from their life to another. */
  connected?: boolean;
};

/** Without words or a painted place, a room holds only the portrait that everybody has just seen. */
const waits = ({ slug, words, invitation }: Host) => Boolean(words.length || invitation || placeOf(slug));

type Asked = {
  of: { kind: keyof Around; slug: string };
  hosts: Host[];
  walks: Pilgrimage[];
  art: (src: string) => Picture;
};

export function doorsOf({ of: { kind, slug }, hosts, walks, art }: Asked): Doors | undefined {
  // Whoever has a painted place comes before the others.
  const rooms = hosts.filter(waits).toSorted((one, other) => Number(Boolean(placeOf(other.slug))) - Number(Boolean(placeOf(one.slug)))).map((host) => roomOf(host, art));
  const paths = walks.map((walk) => pathOf(walk, art));
  // A saint invites people to sit down. A place or a tradition sends them on their way.
  const [first, ...rest] = kind === "saints" ? [...rooms, ...paths] : [...paths, ...rooms];
  if (!first) return undefined;
  const stops = walks.flatMap(({ href, stops: all }) =>
    all.filter((stop) => (kind === "saints" ? stop.number && stop.saints.some((saint) => saint.slug === slug) : stop.slug === slug))
      .map((stop): Door => ({ href: `${href}#${stop.slug}` as Route, over: `Along the pilgrimage · ${plain(stop.title)}`, title: stop.subtitle ?? stop.title })));
  const others = [...stops, ...rest.map(({ href, over, title }): Door => (rooms.some((room) => room.href === href) ? { href, over: title, title: over } : { href, over, title }))];
  // Whoever can be met here is also met among all the others.
  const among = rooms.length ? [...(hosts.some(({ connected }) => connected) ? [CONSTELLATION] : []), POND] : [];
  return { first, others: [...others, ...among.slice(0, Math.max(0, 3 - others.length))] };
}

const CONSTELLATION: Door = { href: "/experiences/constellation", over: "Lives intertwined", title: "The Constellation of Saints" };
const POND: Door = { href: "/experiences/lotus-pond", over: "Each lotus is a saint", title: "The Lotus Pond" };

/** The four who have a painted place are met there. All others are met by the water of the pond. */
function roomOf({ slug, shortName, portrait, words, invitation, whose }: Host, art: Asked["art"]): PaintedDoor {
  const place = placeOf(slug);
  const picture = portrait && (portrait.kind === "photograph" ? "A photograph" : "A portrait");
  const said = words.length ? (whose ? `${whose} words` : `words of ${shortName}`) : undefined;
  return {
    href: `/sit/${slug}` as Route,
    over: shortName,
    title: "Sit with me",
    words: place?.waits ?? invitation ?? (picture && said ? `${picture}, and ${said}` : undefined),
    picture: art(place?.paintings[2] ?? "/art/pond/water-wide.webp"),
    ground: place ? "night" : "celadon"
  };
}

/** What is painted on the way into a pilgrimage, and how it is told in one line. A new one shows its own picture. */
const PATHS: Record<string, { words: string; picture: `/art/${string}` }> = {
  ashtavinayak: { words: "Eight temples of Ganesha in Maharashtra", picture: "/art/scenes/door-ashtavinayak.webp" },
  "twelve-forests": { words: "Twelve forests on the banks of the Yamuna", picture: "/art/scenes/door-twelve-forests.webp" }
};

function pathOf({ slug, href, title, picture }: Pilgrimage, art: Asked["art"]): PaintedDoor {
  const painted = PATHS[slug];
  return { href, over: "Pilgrimage", title, words: painted?.words, picture: painted ? art(painted.picture) : picture, ground: "indigo", high: Boolean(painted) };
}
