import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Remember } from "@/components/frame/remember";
import { Outline } from "@/components/reading/outline";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Around } from "@/components/shelves/around";
import { DraftMark } from "@/components/states/draft-mark";
import { plain } from "@/lib/design/titles";
import { getEssay, getEssays } from "@/lib/library";
import { leadOf } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import styles from "./essay.module.css";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getEssays());

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const essay = await getEssay((await params).slug);
  if (!essay) return {};
  const { title, opening, picture } = essay;
  return { title: plain(title), description: opening, openGraph: shared(picture) };
}

/** An essay opens with its poster, as a story does. Then nothing disturbs the text. */
export default async function EssayPage({ params }: PageProps<"/journal/[slug]">) {
  const essay = await getEssay((await params).slug);
  if (!essay) notFound();
  const { href, title, kind, over, text, saints, sources, draft } = essay;
  const item = { href, title, kind };
  // Whom to sit with is clear only where the essay tells of one saint. Then the name also stands on its poster.
  const saint = over !== "Essay" || saints.length === 1 ? saints.find((person) => person.href) : undefined;
  return (
    <>
      <PosterOpening reading={essay} note={`${text.minutes} min read`} lead={leadOf(essay)}>
        {saint && <Action href={`/sit/${saint.slug}`} tone="accent">Sit with <em>{saint.shortName}</em></Action>}
      </PosterOpening>
      <Band>
        <div className={styles.essay}>
          <aside className={styles.outline}><Outline chapters={text.chapters} /></aside>
          <div className={styles.text}>
            <Passages page={item}><Prose text={text} initial /></Passages>
            <Save item={item} />
            <Sources sources={sources} />
          </div>
        </div>
      </Band>
      <Around of={essay} people="People in this *essay*" />
      <Remember reading={href} />
      {draft && <DraftMark />}
    </>
  );
}
