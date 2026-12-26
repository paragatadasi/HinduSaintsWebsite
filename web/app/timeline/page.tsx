import type { Metadata } from "next";
import { isDrawn } from "@/components/map/drawn";
import { byCentury, inTime } from "@/lib/centuries";
import { getGreeting, getPlaces, getSaints, type Saint } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { Timeline, type Person } from "./timeline";

export const metadata: Metadata = {
  title: "Through the centuries",
  description: "Everybody in the archive in the century they lived in, from the oldest to the newest, and those whose dates nobody knows."
};

export default async function TimelinePage() {
  const [saints, places, [first]] = await Promise.all([getSaints(), getPlaces(), getGreeting()]);
  const onMap = new Set(places.filter(isDrawn).map(({ slug }) => slug));
  const people = inTime(saints);
  return (
    <Timeline
      people={people.map((saint) => personOf(saint, onMap))}
      rows={byCentury(people).map((row) => ({ century: row.century, people: row.saints.map((saint) => people.indexOf(saint)) }))}
      first={people.indexOf(first)}
    />
  );
}

/** Only what the timeline shows. There are hundreds of them, and all are sent at once. */
function personOf({ slug, name, href, ground, portrait, dates, summary, places, alsoKnownAs }: Saint, onMap: Set<string>): Person {
  const place = places.find((ref) => onMap.has(ref.slug)) ?? places[0];
  return {
    slug,
    name,
    href: href!,
    ground,
    portrait: portrait && { ...portrait, alt: "", credit: undefined, origin: undefined },
    dates,
    about: summary && firstWords(summary),
    place: place && { name: place.name.split(",")[0], href: onMap.has(place.slug) ? `/map#${place.slug}` : place.href, onMap: onMap.has(place.slug) },
    names: alsoKnownAs
  };
}
