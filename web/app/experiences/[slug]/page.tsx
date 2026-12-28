import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { PageTools } from "@/components/actions/page-tools";
import { Band } from "@/components/frame/band";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { LineShelf } from "@/components/shelves/shelf";
import { DraftMark } from "@/components/states/draft-mark";
import { Lean } from "@/components/type/lean";
import { scenesOf, walkOf } from "@/lib/design/pilgrimages";
import { plain } from "@/lib/design/titles";
import { getArt, getPilgrimage, getPilgrimages } from "@/lib/library";
import type { Pilgrimage, Stop } from "@/lib/library";
import type { Picture } from "@/lib/library/schema";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { hasBanner, shared } from "@/lib/share";
import styles from "./pilgrimage.module.css";
import { Walk, type Page } from "./walk";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getPilgrimages());

export async function generateMetadata({ params }: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const pilgrimage = await getPilgrimage((await params).slug);
  if (!pilgrimage) return {};
  const { slug, title, text, picture } = pilgrimage;
  return {
    title: plain(title),
    description: firstWords(text.markdown),
    openGraph: await shared(hasBanner(slug) ? slug : picture)
  };
}

/** A pilgrimage: one long walk through a painted land, from its opening past every stop and back to where it began. */
export default async function PilgrimagePage({ params }: PageProps<"/experiences/[slug]">) {
  const pilgrimage = await getPilgrimage((await params).slug);
  if (!pilgrimage) notFound();
  const { slug, title, echoes, sources, draft } = pilgrimage;
  const { opening, chapters } = partsOf(pilgrimage), pictures = await picturesOf(slug);
  return (
    <>
      <Walk slug={slug} title={plain(title)} pages={pagesOf(pilgrimage, opening, pictures)} pictures={pictures} />
      {chapters.map(({ name, question, markdown }) => (
        <Band key={name}>
          <div className={styles.chapter}>
            <div className={styles.question}>
              <p className="type-body accent"><em>{name}</em></p>
              <h2 className="type-hero">{question}</h2>
            </div>
            <Prose text={{ markdown }} />
          </div>
        </Band>
      ))}
      <LineShelf title="Further *reading*" lines={echoes} />
      {sources.length > 0 && <Band><Sources sources={sources} /></Band>}
      {draft && <DraftMark />}
    </>
  );
}

/** What is written on the way. All of it is in the page from the beginning, and is seen where it belongs. */
function pagesOf({ slug: walk, href, over, title, invitation, picture, stops }: Pilgrimage, opening: string, pictures: Record<string, Picture>): Page[] {
  const [first] = stops, elsewhere = new Set(stops.map(({ place }) => place).filter(Boolean)).size > 1;
  // On the thread each stop is what the opening painting of the study shows there.
  const coinOf = ({ spot }: Stop): Picture => (spot ? { ...picture, face: [spot.x / 100, spot.y / 100, walkOf(walk).coin, 0] } : first.picture);
  return [
    {
      title: plain(title),
      words: <><Over>{over}</Over><h1 className="type-hero"><Lean>{title}</Lean></h1><Prose text={{ markdown: opening }} voice="body" /></>,
      tools: <PageTools bare href={href} />,
      foot: <Action href={`#${first.slug}`} arrow="right" line>{invitation}</Action>
    },
    ...stops.map((stop, index): Page => {
      const { slug, number, title: name } = stop;
      if (!number) return { slug, title: plain(name), words: <ReturnWords stop={stop} />, foot: <Action href={`#${first.slug}`} arrow="right" line>Return to {plain(first.title)}</Action> };
      const shown = Object.values(pictures).find(({ src }) => src.endsWith(`/figure-${String(index + 1).padStart(2, "0")}.webp`));
      return { slug, number, title: plain(name), coin: coinOf(stop), words: <StopWords stop={elsewhere ? stop : { ...stop, place: undefined }} of={stops.length - 1} shown={shown?.alt} /> };
    })
  ];
}

const Over = ({ children }: { children: ReactNode }) => <p className="type-body accent"><em>{children}</em></p>;

/** Somebody who followed a link to a stop begins to read at its title. */
const Title = ({ children }: { children: string }) => <h2 className="type-hero" tabIndex={-1}><Lean>{children}</Lean></h2>;

function StopWords({ stop: { number, place, title, subtitle, text, echoes }, of, shown }: { stop: Stop; of: number; shown?: string }) {
  return (
    <>
      <Over>{number} / {of}{place && ` · ${place}`}</Over>
      <Title>{title}</Title>
      {subtitle && <p className="type-lead"><em>{subtitle}</em></p>}
      <Prose text={text} voice="body" />
      {echoes.map((line) => <Action key={line.href} href={line.href} arrow="right" tone="accent"><Lean>{line.title}</Lean></Action>)}
      {shown && <p className="unseen" data-aside>{shown}</p>}
    </>
  );
}

/** Not the way back in the browser: a place of its own, where the first scene is seen with other eyes. */
function ReturnWords({ stop: { title, subtitle, text, verse, verseSource } }: { stop: Stop }) {
  return (
    <>
      <Over>Return{subtitle && ` · ${subtitle}`}</Over>
      <Title>{title}</Title>
      <Prose text={text} voice="body" />
      {verse && (
        <blockquote className={styles.verse}>
          <p className="type-lead"><em>“{verse}”</em></p>
          {verseSource && <footer className="type-body accent"><Lean>{verseSource}</Lean></footer>}
        </blockquote>
      )}
    </>
  );
}

/** Everything that is drawn on the way. */
async function picturesOf(slug: string) {
  const drawn = scenesOf(slug).flatMap(({ layers, figure }) => [...layers.map(({ src }) => src), ...(figure ? [figure.src] : [])]);
  return Object.fromEntries(await Promise.all([...new Set(drawn)].map(async (src) => [src, await getArt(src)] as const)));
}

/** The text of a pilgrimage, taken apart: what opens it, and what follows below the walk under a heading of its own, each time with a question first. */
function partsOf({ text }: Pilgrimage) {
  const [opening, ...chapters] = text.markdown.split(/^## /m);
  return {
    opening,
    chapters: chapters.map((chapter) => {
      const [name, question, ...rest] = chapter.trim().split(/\n{2,}/);
      return { name, question, markdown: rest.join("\n\n") };
    })
  };
}
