import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Remember } from "@/components/frame/remember";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Outline } from "@/components/reading/outline";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Around } from "@/components/shelves/around";
import { DraftMark } from "@/components/states/draft-mark";
import { PageOpening } from "@/components/type/page-opening";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import { getCollections, getEssay, getEssays } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import styles from "./essay.module.css";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getEssays());

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const essay = await getEssay((await params).slug);
  if (!essay) return {};
  const { title, opening, picture: { src, width, height, alt } } = essay;
  return { title: plain(title), description: opening, openGraph: { images: [{ url: src, width, height, alt }] } };
}

/** An essay opens like a page of a magazine: how long it takes, its title, its picture. Then nothing disturbs the text. */
export default async function EssayPage({ params }: PageProps<"/journal/[slug]">) {
  const essay = await getEssay((await params).slug);
  if (!essay) notFound();
  const { slug, href, title, kind, text, picture, saints, source, draft } = essay;
  const item = { href, title, kind };
  const saint = saints.find((person) => person.href);
  const collections = (await getCollections()).filter(({ readings }) => readings.some((reading) => reading.href === href));
  return (
    <>
      <PageOpening title={title} over={`${text.minutes} min read`}>
        <Morph name={`reading-${slug}`}>
          <div className={styles.picture} style={vars({ "--own": `${picture.width}px`, "--ratio": picture.width / picture.height })}><Picture of={picture} sizes="(width < 720px) 90vw, 41rem" first /></div>
        </Morph>
        {saint && <Action href={`/sit/${saint.slug}`} tone="accent">Sit with <em>{saint.shortName}</em></Action>}
      </PageOpening>
      <Band>
        <div className={styles.essay}>
          <aside className={styles.outline}><Outline chapters={text.chapters} /></aside>
          <div className={styles.text}>
            <Passages page={item}><Prose text={text} initial /></Passages>
            <Save item={item} />
            <Sources sources={source ? [source] : []} />
          </div>
        </div>
      </Band>
      <Around of={{ ...essay, collections }} people="People in this *essay*" />
      <Remember reading={href} />
      {draft && <DraftMark />}
    </>
  );
}
