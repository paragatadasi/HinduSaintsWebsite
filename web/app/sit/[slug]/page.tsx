import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { Afloat } from "@/components/water/afloat";
import { GROUND_COLOURS } from "@/lib/design/grounds";
import { leaningName } from "@/lib/design/names";
import { worldOf } from "@/lib/design/sitting";
import { getArt, getSaint, getSaints } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { Room } from "./room";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getSaints());

export const viewport: Viewport = { themeColor: GROUND_COLOURS.teal.surface };

export async function generateMetadata({ params }: PageProps<"/sit/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  return saint ? { title: `Sit with ${saint.shortName}`, description: saint.words[0] ? `“${saint.words[0].text}”` : undefined } : {};
}

/** A room for one saint: their face, their words if the library has some, and the water. */
export default async function SitPage({ params }: PageProps<"/sit/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint?.href) notFound();
  const { slug, shortName, href, words, invitation } = saint;
  const { ground, scenes, rest, present } = worldOf(slug);
  const pictures = await Promise.all(scenes.map(({ picture }) => getArt(picture)));
  return (
    <Room
      saint={{ slug, name: shortName, href }}
      words={words}
      ground={ground}
      rest={rest}
      ratio={pictures[0].width / pictures[0].height}
      scenes={scenes.map((scene, place) => ({ ...scene, picture: <Picture of={pictures[place]} fill sizes="100vw" first={place === 0} /> }))}
      open={!present && !words.length && !invitation}
      face={!present && <Morph of="saint" slug={slug}><Afloat saint={saint} size="var(--face)" first /></Morph>}
    >
      <h1 className="type-title"><Lean>{leaningName(shortName)}</Lean></h1>
      {invitation && <p className="type-heading">{invitation}</p>}
    </Room>
  );
}
