import { getLines, getPilgrimages, getReadingsAbout } from "@/lib/library";
import { LineShelf } from "./shelf";

/** The end of a place or a tradition: the pilgrimage that leads there, and the collections it belongs to. */
export async function Further({ what, slug }: { what: "places" | "traditions"; slug: string }) {
  const [readings, pilgrimages] = await Promise.all([getReadingsAbout(what, slug), getPilgrimages()]);
  const walks = pilgrimages.filter((pilgrimage) => pilgrimage[what].some((named) => named.slug === slug));
  return <LineShelf title="Explore *further*" lines={await getLines([...walks, ...readings.filter(({ kind }) => kind === "Collection")])} />;
}
