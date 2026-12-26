import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isElsewhere } from "@/components/actions/out-link";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { placeOf, type Passage } from "@/lib/design/sitting";
import { getArt, getLines, getSaint, getSaints } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { Photograph } from "./photograph";
import { Room } from "./room";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf((await getSaints()).filter(({ sit }) => sit));

export async function generateMetadata({ params }: PageProps<"/sit/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  return saint?.sitting ? { title: `Sit with ${saint.shortName}`, description: `“${saint.sitting.words[0].text.replaceAll("\n", " ")}”` } : {};
}

/** Somebody's photograph and their words, and for a few of them a painted place to step into. Nobody is met here without both (lib/library/sitting.ts). */
export default async function SitPage({ params }: PageProps<"/sit/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint?.href || !saint.sitting) notFound();
  const { slug, shortName, href, sitting: { photograph, words } } = saint;
  const place = placeOf(slug);
  return (
    <Room
      saint={{ slug, name: shortName, href }}
      words={words}
      photograph={<Morph of="saint" slug={slug}><Photograph of={photograph} /></Morph>}
      place={place && {
        ...place,
        paintings: await Promise.all(place.paintings.map(async (painting) => <Picture key={painting} of={await getArt(painting)} fill sizes="max(100vw, 200vh)" first />)),
        passages: (await Promise.all(place.passages.map(async (passage) => ((await isThere(passage)) ? [passage] : [])))).flat()
      }}
    />
  );
}

/** What is told in a painting stands on a page of this site. It waits there with the page while nobody has approved it. */
const isThere = async ({ link, from = link.href }: Passage) =>
  (await Promise.all([link.href, from].map(async (href) => isElsewhere(href) || (await getLines([{ href: href.split("#")[0] }])).length > 0))).every(Boolean);
