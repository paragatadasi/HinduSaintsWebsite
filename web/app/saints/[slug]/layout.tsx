import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Hero } from "@/components/frame/hero";
import { Remember } from "@/components/frame/remember";
import { Ribbon } from "@/components/frame/ribbon";
import { Icon } from "@/components/icon";
import { Crop } from "@/components/pictures/crop";
import { Medallion } from "@/components/pictures/medallion";
import { Morph } from "@/components/pictures/morph";
import { DraftMark } from "@/components/states/draft-mark";
import { LifeDates } from "@/components/type/life-dates";
import { fillsCover } from "@/lib/design/framing";
import { leaningName } from "@/lib/design/names";
import { plain } from "@/lib/design/titles";
import { getSaint, getSaints } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import { SITE } from "@/lib/site";
import { BackToLife } from "./back-to-life";
import styles from "./layout.module.css";
import { partsOf } from "./parts";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getSaints());

export async function generateMetadata({ params }: LayoutProps<"/saints/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  if (!saint) return {};
  return {
    title: { default: saint.name, template: `%s · ${saint.name}` },
    description: firstWords(saint.lead ?? saint.summary ?? SITE.description),
    openGraph: shared(saint.portrait)
  };
}

/** The opening and the ribbon, the same for all parts of a profile. Every saint uses it: what is not known is left out. */
export default async function SaintLayout({ params, children }: LayoutProps<"/saints/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  const { slug, name, shortName, ground, portrait, born, samadhi, lead, life, places, traditions, draft } = saint;
  const href = `/saints/${slug}`;
  // "his life", "her life", or "the life" where nobody has said which.
  const theLife = life && { href: `${href}#life`, words: plain(life.title).toLowerCase() };
  return (
    <>
      <Hero
        title={leaningName(name)}
        ground={ground}
        picture={portrait && fillsCover(portrait)
          ? <Morph name={`saint-${slug}`}><Crop of={portrait} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={portrait} first /></Morph>
          : <span className={styles.blank}>{portrait ? <Medallion portrait={portrait} name={name} ground={ground} size="var(--size-sun)" printed /> : <Icon name="lotus" />}</span>}
        over={(born || samadhi) && <LifeDates born={born?.text} samadhi={samadhi?.text} />}
        lead={lead}
        facts={[
          { label: "Place", value: places[0] && <Action href={places[0].href}>{places[0].name}</Action> },
          { label: "Tradition", value: traditions[0] && <Action href={traditions[0].href}>{traditions[0].name}</Action> }
        ].filter(({ value }) => value)}
      >
        {theLife && <Action href={theLife.href} arrow="down">Read {theLife.words}</Action>}
        <Action href={`/sit/${slug}`}>Sit with me</Action>
        <Save bare item={{ href, title: name, kind: "Saint" }} />
      </Hero>
      <Ribbon base={href} label={`About ${name}`} parts={partsOf(saint)} />
      {children}
      <BackToLife href={theLife?.href ?? href}>Back to {theLife?.words ?? shortName}</BackToLife>
      <Remember saint={slug} />
      {draft && <DraftMark />}
    </>
  );
}
