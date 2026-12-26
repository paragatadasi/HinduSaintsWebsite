import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isElsewhere } from "@/components/actions/out-link";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { photographOf, placeOf, type Passage } from "@/lib/design/sitting";
import { getArt, getLines, getSaint, getSaints } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { Photograph } from "./photograph";
import { Room } from "./room";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getSaints());

export async function generateMetadata({ params }: PageProps<"/sit/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  return saint ? { title: `Sit with ${saint.shortName}`, description: saint.words[0] ? `“${saint.words[0].text}”` : undefined } : {};
}

/** Somebody's photograph and their words, if the library has some, and for a few of them a painted place to step into. */
export default async function SitPage({ params }: PageProps<"/sit/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint?.href) notFound();
  const { slug, shortName, href, words, invitation, portrait } = saint;
  const [place, photograph] = [placeOf(slug), photographOf(slug)];
  return (
    <Room
      saint={{ slug, name: shortName, href }}
      words={words}
      photograph={<Morph of="saint" slug={slug}><Photograph of={photograph ? await getArt(photograph) : portrait} water={await getArt("/art/pond/water-wide.webp")} /></Morph>}
      place={place && {
        ...place,
        paintings: await Promise.all(place.paintings.map(async (painting) => <Picture key={painting} of={await getArt(painting)} fill sizes="max(100vw, 200vh)" first />)),
        passages: (await Promise.all(place.passages.map(async (passage) => ((await isThere(passage)) ? [passage] : [])))).flat()
      }}
    >
      {invitation && <p className="type-lead">{invitation}</p>}
    </Room>
  );
}

/** What is told in a painting stands on a page of this site. It waits there with the page while nobody has approved it. */
const isThere = async ({ link, from = link.href }: Passage) =>
  (await Promise.all([link.href, from].map(async (href) => isElsewhere(href) || (await getLines([{ href: href.split("#")[0] }])).length > 0))).every(Boolean);
