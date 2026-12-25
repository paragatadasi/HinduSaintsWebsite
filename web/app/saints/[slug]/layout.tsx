import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Hero } from "@/components/frame/hero";
import { Ribbon, type RibbonPart } from "@/components/frame/ribbon";
import { Crop } from "@/components/pictures/crop";
import { Morph } from "@/components/pictures/morph";
import { DraftMark } from "@/components/states/draft-mark";
import { LifeDates } from "@/components/type/life-dates";
import { fillsCover } from "@/lib/design/framing";
import { leaningName } from "@/lib/design/names";
import { plain } from "@/lib/design/titles";
import { getSaint, getSaints, type Profile } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { SITE } from "@/lib/site";
import { Met } from "./met";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getSaints());

export async function generateMetadata({ params }: LayoutProps<"/saints/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  if (!saint) return {};
  return {
    title: { default: saint.name, template: `%s · ${saint.name}` },
    description: firstWords(saint.lead ?? saint.summary ?? SITE.description),
    openGraph: { images: saint.portrait && [{ url: saint.portrait.src, width: saint.portrait.width, height: saint.portrait.height, alt: saint.portrait.alt }] }
  };
}

/** The opening and the ribbon, the same for all parts of a profile. Every saint uses it: what is not known is left out. */
export default async function SaintLayout({ params, children }: LayoutProps<"/saints/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  const { slug, name, ground, portrait, born, samadhi, dates, lead, life, places, traditions, draft } = saint;
  const href = `/saints/${slug}`;
  return (
    <>
      <Hero
        title={leaningName(name)}
        ground={ground}
        picture={portrait && fillsCover(portrait) && <Morph name={`saint-${slug}`}><Crop of={portrait} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={portrait} first /></Morph>}
        over={<LifeDates born={born?.text} samadhi={samadhi?.text} dates={dates} />}
        lead={lead}
        facts={[
          { label: "Place", value: places[0] && <Action href={places[0].href}>{places[0].name}</Action> },
          { label: "Tradition", value: traditions[0] && <Action href={traditions[0].href}>{traditions[0].name}</Action> }
        ].filter(({ value }) => value)}
      >
        {life && <Action href={`${href}#life`} arrow="down">Read {plain(life.title).toLowerCase()}</Action>}
        <Action href={`/sit/${slug}`}>Sit with me</Action>
        <Save bare item={{ href, title: name, kind: "Saint" }} />
      </Hero>
      <Ribbon base={href} label={`About ${name}`} parts={partsOf(saint)} />
      {children}
      <Met slug={slug} />
      {draft && <DraftMark />}
    </>
  );
}

/** Only what has something in it. */
function partsOf({ connections, places, stories, posts, pilgrimages, invitation, words }: Profile): RibbonPart[] {
  return [
    { segment: null, label: "Life", icon: "life" },
    ...(connections.length ? [{ segment: "connections", label: "Connections", icon: "connections" } as const] : []),
    ...(places.length ? [{ segment: "places", label: "Places", icon: "places" } as const] : []),
    ...(stories.length || posts.length ? [{ segment: "stories", label: "Stories", icon: "stories" } as const] : []),
    ...(pilgrimages.length || invitation || words.length ? [{ segment: "experiences", label: "Experiences", icon: "experiences" } as const] : [])
  ];
}
