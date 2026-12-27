/**
 * The ways into something that is not a text: a room to sit in with a saint, a pilgrimage, one of its stops, the pond. The one
 * that belongs most closely to a page stands there as a landscape, and the others are quiet links below it. Where there is
 * none that belongs to exactly this saint, place, tradition or text, there are no doors at all.
 */
import type { Route } from "next";
import { labelOf } from "@/lib/design/names";
import { placeOf } from "@/lib/design/sitting";
import { plain } from "@/lib/design/titles";
import { EXPERIENCES } from "./experiences";
import type { Around, Door, Doors, Entrance, Essay, Pilgrimage, Saint } from "./records";
import type { Picture } from "./schema";

/** A saint. Without `sit` nobody can sit down with them, and there is no room to lead to (sitting.ts). */
export type Host = Pick<Saint, "slug" | "shortName" | "sit"> & {
  /** Known only where somebody has written "His life" or "Her life". */
  whose?: "his" | "her";
  /** Whether a thread leads from their life to another. */
  connected?: boolean;
};

type Asked = {
  /** The name of a place is also the name of its painting, where somebody sits at exactly this one. `saints` are those an editor names for it, in that order. */
  of: { kind: keyof Around; slug: string; name?: string; saints?: string[] };
  hosts: Host[];
  walks: Pilgrimage[];
  art: (src: string) => Picture;
};

export function doorsOf({ of: { kind, slug, name, saints: named = [] }, hosts, walks, art }: Asked): Doors | undefined {
  // Whoever sits at this very place comes first, then those an editor names, then whoever has a painted place at all.
  const turn = (host: Host) => { const place = placeOf(host.slug), at = named.indexOf(host.slug); return place && place.name === name ? -1 : at >= 0 ? at : named.length + (place ? 0 : 1); };
  const rooms = hosts.toSorted((one, other) => turn(one) - turn(other)).flatMap((host) => roomOf(host, art) ?? []);
  // The way that names somebody most often is theirs.
  const own = ({ stops }: Pilgrimage) => stops.filter((stop) => (kind === "saints" ? stop.number && stop.saints.some((saint) => saint.slug === slug) : (stop.at ?? stop.slug) === slug));
  const ways = walks.toSorted((one, other) => own(other).length - own(one).length);
  const paths = ways.flatMap((walk) => entranceTo(walk.slug) ?? []);
  // A saint invites people to sit down. A place or a tradition sends them on their way.
  const [first, ...rest] = kind === "saints" ? [...rooms, ...paths] : [...paths, ...rooms];
  if (!first) return undefined;
  const stops = ways.flatMap((walk) => own(walk).map((stop): Door => ({ href: `${walk.href}#${stop.slug}` as Route, over: `Along the pilgrimage · ${plain(stop.title)}`, title: stop.subtitle ?? stop.title })));
  const others = [...stops, ...rest.map(({ href, over, title }): Door => (rooms.some((room) => room.href === href) ? { href, over: plain(title), title: over } : { href, over, title }))];
  // Whoever can be met here is also met among all the others.
  const among = rooms.length ? [...(hosts.some(({ connected }) => connected) ? [CONSTELLATION] : []), POND] : [];
  return { first, others: [...others, ...among.slice(0, Math.max(0, 3 - others.length))] };
}

const CONSTELLATION: Door = { href: "/experiences/constellation", over: "Lives intertwined", title: "The Constellation of Saints" };
const POND: Door = { href: "/experiences/lotus-pond", over: "Each lotus is a saint", title: "The Lotus Pond" };

/** Whoever has a painted place is met there. All others are met by the water of the pond, where each lotus is a saint. */
export function roomOf({ slug, shortName, sit, whose }: Host, art: Asked["art"]): Entrance | undefined {
  const place = placeOf(slug);
  return sit && {
    href: sit,
    over: shortName,
    title: "Sit *with me*",
    line: place?.waits ?? `A photograph, and ${whose ? `${whose} words` : `words of ${shortName}`}`,
    action: "Sit for a while",
    land: place ? { painting: art(place.paintings[2]), lamp: place.lamp, figure: place.figure } : "lotus-pond"
  };
}

/** The way into an experience that Home shows, with the words it has there. */
export function entranceTo(slug: string): Entrance | undefined {
  const found = EXPERIENCES.find((experience) => experience.slug === slug);
  return found && { href: `/experiences/${found.slug}` as Route, over: found.pilgrimage ? "Pilgrimage" : "Experience", title: found.title, line: found.lines, action: found.action, land: found.slug };
}

/**
 * Whom to sit with after a text: whoever its poster names, and in a story otherwise the first of its saints, if somebody can sit
 * with them. An essay about several of them belongs to nobody.
 */
export function hostAfter({ kind, over, saints }: Pick<Essay, "kind" | "over" | "saints">): Saint | undefined {
  const people = saints.filter(({ href }) => href);
  const named = people.find(({ shortName }) => labelOf(shortName) === over);
  return [named, kind === "Journal" && people.length > 1 ? undefined : people[0]].find((person) => person?.sit);
}

/** The first experience a text leads to. Its page ends with the way in, and whatever else the text names stays a link in it. */
export const experienceIn = (markdown: string) => /\]\(\/experiences\/([\w-]+)/.exec(markdown)?.[1];
