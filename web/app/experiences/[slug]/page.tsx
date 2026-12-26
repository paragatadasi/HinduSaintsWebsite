import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Picture } from "@/components/pictures/picture";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { LineShelf } from "@/components/shelves/shelf";
import { DraftMark } from "@/components/states/draft-mark";
import { Lean } from "@/components/type/lean";
import { worldOf } from "@/lib/design/pilgrimages";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import { getArt, getPilgrimage, getPilgrimages } from "@/lib/library";
import type { Pilgrimage, Stop } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import styles from "./pilgrimage.module.css";
import { Shutter } from "./shutter";
import { GoOn, Stops, Walk, WayRibbon } from "./walk";

/** Beside the words on a laptop, below them on anything narrower. */
const HALF = "(width < 1080px) 100vw, 50vw";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getPilgrimages());

export async function generateMetadata({ params }: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const pilgrimage = await getPilgrimage((await params).slug);
  if (!pilgrimage) return {};
  const { title, text, picture } = pilgrimage;
  return {
    title: plain(title),
    description: firstWords(text.markdown),
    openGraph: shared(picture)
  };
}

/** A pilgrimage: its introduction, then the way with all its stops, which ends where it began. */
export default async function PilgrimagePage({ params }: PageProps<"/experiences/[slug]">) {
  const pilgrimage = await getPilgrimage((await params).slug);
  if (!pilgrimage) notFound();
  const { slug, title, picture, stops, echoes, sources, draft } = pilgrimage;
  const { ground, sign, blossom, closer } = worldOf(slug);
  const leaves = blossom && await getArt(blossom);
  const { opening, quotation, chapters } = partsOf(pilgrimage);
  // On the way each stop is what its halo shows in the opening picture. Whoever returns to the first one sees it again.
  const spotOf = ({ spot, subtitle }: Stop) => spot ?? (subtitle === stops[0].title ? stops[0].spot : undefined);
  const signOf = (stop: Stop) => {
    const spot = spotOf(stop);
    return spot ? { ...picture, face: [spot.x / 100, spot.y / 100, sign, 0] as [number, number, number, number] } : stop.picture;
  };
  return (
    <>
      <Walk pilgrimage={slug} stops={stops.map((stop) => ({ slug: stop.slug, number: stop.number, title: plain(stop.title), place: stop.place, picture: signOf(stop) }))}>
        <header className={styles.folio} data-ground={ground} style={vars({ "--ratio": picture.width / picture.height })}>
          <Shutter pilgrimage={slug}><Picture of={picture} fill sizes={HALF} decorative /></Shutter>
          <div className={styles.words} data-ground="paper">
            <p className="type-caps accent">{pilgrimage.over}</p>
            <h1 className="type-hero accent"><Lean>{title}</Lean></h1>
            <Prose text={{ markdown: opening }} />
            <p className={`type-body accent ${styles.invitation}`}><em>{pilgrimage.invitation}</em></p>
            <GoOn />
          </div>
          <Plate pilgrimage={pilgrimage} />
        </header>

        {quotation && (
          <Band ground="forest">
            <blockquote className={styles.quotation}>
              <p className="type-heading"><em>{quotation.words}</em></p>
              <footer className="type-small quiet"><Lean>{quotation.by}</Lean></footer>
            </blockquote>
          </Band>
        )}
        {chapters.map(({ name, question, markdown }) => (
          <Band key={name}>
            <div className={styles.chapter}>
              <h2 className={styles.question}><span className="type-caps quiet">{name}</span><span className="type-title">{question}</span></h2>
              <Prose text={{ markdown }} />
            </div>
          </Band>
        ))}

        <WayRibbon title={plain(title)} />
        <Stops ground={ground} tallest={Math.max(...stops.filter(({ number }) => number).map((stop) => stop.picture.height / stop.picture.width))}>
          {stops.map((stop) => (stop.number
            ? <StopView key={stop.slug} stop={stop} of={stops.length - 1} leaves={leaves} />
            : <Return key={stop.slug} stop={stop} first={stops[0]} closer={closer} />))}
        </Stops>
      </Walk>
      <LineShelf title="Further *reading*" lines={echoes} />
      {sources.length > 0 && <Band><Sources sources={sources} /></Band>}
      {draft && <DraftMark />}
    </>
  );
}

/** The opening picture. Whatever can be entered in it has a halo. */
function Plate({ pilgrimage: { picture, stops } }: { pilgrimage: Pilgrimage }) {
  return (
    <div className={styles.plate}>
      <Picture of={picture} sizes={HALF} first />
      <ol>
        {stops.map(({ slug, number, title, place, spot }) => spot && (
          <li key={slug} className={styles.spot} style={vars({ "--x": `${spot.x}%`, "--y": `${spot.y}%`, "--place": number })}>
            <a href={`#${slug}`} className={styles.halo} aria-label={`${plain(title)}${place ? `, ${place}` : ""}`}><span className="type-small" data-ground="forest">{plain(title)}</span></a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StopView({ stop: { number, place, title, subtitle, text, verse, verseSource, picture, echoes }, of, leaves }: { stop: Stop; of: number; leaves?: Stop["picture"] }) {
  return (
    <>
      <div className={styles.words} data-ground="paper">
        <p className="type-caps accent">{number} / {of}{place && ` · ${place}`}</p>
        <StopTitle title={title} />
        {subtitle && <p className={`type-lead quiet ${styles.subtitle}`}><em>{subtitle}</em></p>}
        <Prose text={text} />
        {echoes.map((line) => <Action key={line.href} href={line.href} arrow="right" tone="accent"><Lean>{line.title}</Lean></Action>)}
      </div>
      <div className={styles.panel}>
        {leaves && <div className={styles.leaves}><Picture of={leaves} sizes="(width < 1080px) 1px, 22vw" decorative /></div>}
        {verse && <Verse className={styles.verse} words={verse} source={verseSource} />}
        <Picture of={picture} sizes={HALF} />
      </div>
    </>
  );
}

/** Not the way back in the browser: a stop of its own, where the first one is seen with other eyes. */
function Return({ stop: { title, subtitle, text, verse, verseSource, picture }, first, closer = 1 }: { stop: Stop; first: Stop; closer?: number }) {
  return (
    <>
      <div className={styles.words} data-ground="paper">
        <p className="type-caps accent">Return{subtitle && ` · ${subtitle}`}</p>
        <StopTitle title={title} />
        <Prose text={text} />
        {verse && <Verse words={verse} source={verseSource} />}
        <Action href={`#${first.slug}`} line>Revisit {plain(first.title)}</Action>
      </div>
      <div className={styles.panel}><div className={styles.arch} style={vars({ "--closer": closer })}><Picture of={picture} fill sizes="(width < 1080px) 76vw, 48vw" /></div></div>
    </>
  );
}

/** Somebody who followed a link to this stop begins to read here. */
const StopTitle = ({ title }: { title: string }) => <h2 className={`type-title accent ${styles.title}`} tabIndex={-1}><Lean>{title}</Lean></h2>;

const Verse = ({ words, source, className }: { words: string; source?: string; className?: string }) => (
  <blockquote className={className}>
    <p className="type-heading"><em>“{words}”</em></p>
    {source && <footer className="type-small quiet"><Lean>{source}</Lean></footer>}
  </blockquote>
);

/**
 * The text of a pilgrimage, taken apart: what opens it, words somebody else said about it (the last line names them),
 * and what follows under a heading of its own, each time with a question first.
 */
function partsOf({ text }: Pilgrimage) {
  const [before, ...chapters] = text.markdown.split(/^## /m);
  const quoted = before.match(/^>.*$/gm)?.map((line) => line.replace(/^>\s*/, "")).filter(Boolean);
  return {
    opening: before.replace(/^>.*$/gm, ""),
    quotation: quoted && { words: quoted.slice(0, -1).join(" "), by: quoted.at(-1)!.replace(/^—\s*/, "") },
    chapters: chapters.map((chapter) => {
      const [name, question, ...rest] = chapter.trim().split(/\n{2,}/);
      return { name, question, markdown: rest.join("\n\n") };
    })
  };
}
