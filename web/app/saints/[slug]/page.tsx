import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Gallery } from "@/components/pictures/gallery";
import { Outline } from "@/components/reading/outline";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { PullQuote } from "@/components/reading/pull-quote";
import { Sources } from "@/components/reading/sources";
import { Empty } from "@/components/states/empty";
import { SectionHead } from "@/components/type/section-head";
import { getSaint, type Profile, type Words } from "@/lib/library";
import styles from "./life.module.css";

/** The first part of a profile: the life of a saint, words they really said, where both come from, and pictures. */
export default async function LifePage({ params }: PageProps<"/saints/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  return (
    <>
      {saint.life ? <Life saint={saint} life={saint.life} /> : <Untold name={saint.name} />}
      {saint.gallery.length > 0 && <Band><Gallery title="In *pictures*" name={saint.name} pictures={saint.gallery} /></Band>}
    </>
  );
}

function Life({ saint: { href, name, shortName, words, sources }, life }: { saint: Profile; life: NonNullable<Profile["life"]> }) {
  return (
    <Band label={`The life of ${name}`} id="life">
      <div className={styles.life}>
        <aside className={styles.outline}><Outline chapters={life.chapters} /></aside>
        <div className={styles.text}>
          <SectionHead title={life.title} />
          <Passages page={{ href: href!, title: name, kind: "Saint" }}>
            <div className={styles.parts}>
              {spread(life.markdown, words).map((part, index) => (
                typeof part === "string"
                  ? <Prose key={index} text={{ ...life, markdown: part }} initial={index === 0} level={3} />
                  : <PullQuote key={index} words={part} by={shortName} />
              ))}
            </div>
          </Passages>
          <Sources sources={sources} />
        </div>
      </div>
    </Band>
  );
}

const Untold = ({ name }: { name: string }) => (
  <Empty title="A life *still to be told*">
    <p>We know {name} by name and portrait. The story is still being gathered.</p>
    <Action href="/saints" arrow="right" tone="accent">Meet other saints</Action>
  </Empty>
);

/** Words of the saint stand where the text takes a breath: before its first chapter, and evenly between the others. */
function spread(markdown: string, words: Words[]): Array<string | Words> {
  const chapters = markdown.split(/^(?=## )/m).filter((chapter) => chapter.trim());
  const after = (index: number) => Math.round((index * (chapters.length - 1)) / Math.max(1, words.length - 1));
  const parts: Array<string | Words> = [];
  for (const [place, chapter] of chapters.entries()) {
    const before = parts.at(-1);
    if (typeof before === "string") parts[parts.length - 1] = before + chapter;
    else parts.push(chapter);
    parts.push(...words.filter((_, index) => after(index) === place));
  }
  return parts;
}
