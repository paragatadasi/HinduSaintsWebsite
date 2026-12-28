import type { Metadata } from "next";
import { byCentury } from "@/lib/centuries";
import { getSaints, type Saint } from "@/lib/library";
import { shared } from "@/lib/share";
import { Timeline } from "./timeline";
import type { Person } from "./centuries";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Through the centuries",
  description: "Every saint in the archive once, in the century of their samadhi, from the oldest to the newest. Those without a recorded samadhi stand at the end.",
  openGraph: await shared("timeline")
});

export default async function TimelinePage() {
  return <Timeline centuries={byCentury(await getSaints()).map(({ century, saints }) => ({ century, people: saints.map(personOf) }))} />;
}

/** Only what the timeline shows. There are hundreds of them, and all are sent at once. */
const personOf = ({ slug, name, href, ground, portrait, dates, alsoKnownAs }: Saint): Person => ({
  slug,
  name,
  href: href!,
  ground,
  portrait: portrait && { ...portrait, alt: "", credit: undefined, origin: undefined },
  dates,
  names: alsoKnownAs
});
