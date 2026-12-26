import clsx from "clsx";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Gallery } from "@/components/pictures/gallery";
import { Notes } from "@/components/reading/notes";
import { Outlined } from "@/components/reading/outlined";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { PullQuote } from "@/components/reading/pull-quote";
import { Sources } from "@/components/reading/sources";
import { Empty } from "@/components/states/empty";
import { SectionHead } from "@/components/type/section-head";
import type { Chapter } from "@/lib/design/anchors";
import { plain } from "@/lib/design/titles";
import { getSaint, type Profile, type Words } from "@/lib/library";
import { areListed } from "@/lib/sources";
import styles from "./life.module.css";

/** The first part of a profile: the life of a saint, words they really said, where both come from, and pictures. */
export default async function LifePage({ params }: PageProps<"/saints/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  return (
    <>
      <span className="page-top" />
      {saint.life ? <Life saint={saint} life={saint.life} /> : <Untold saint={saint} />}
      {saint.gallery.length > 0 && (
        // One or two stand in the column of the text. Further out they would look lost.
        <Band width={saint.gallery.length > 2 ? "page" : "reading"}><Gallery title="In *pictures*" name={saint.name} pictures={saint.gallery} /></Band>
      )}
    </>
  );
}

function Life({ saint: { href, name, shortName, words, sources }, life }: { saint: Profile; life: NonNullable<Profile["life"]> }) {
  // Two or three sentences are not a chapter. They are said larger, and without a large first letter.
  const short = life.markdown.length < 280;
  // A saying that the life itself quotes is not repeated.
  const sayings = words.filter(({ text, told }) => !told && !life.markdown.includes(text));
  return (
    <Band label={`The life of ${name}`} id="life">
      <Outlined chapters={outlineOf(life, sources)} title="In this biography">
        <SectionHead title={life.title} />
        <Passages page={{ href: href!, title: name, kind: "Saint" }}>
          <div className={clsx(styles.parts, short && styles.short)}>
            {spread(life.markdown, sayings).map((part, index) => (
              typeof part === "string"
                ? <Prose key={index} text={{ ...life, markdown: part }} initial={index === 0 && !short} level={3} />
                : <PullQuote key={index} words={part} by={shortName} />
            ))}
          </div>
        </Passages>
        <Notes notes={life.notes} />
        <Sources sources={sources} level={3} />
      </Outlined>
    </Band>
  );
}

/** Its beginning, its chapters and its sources. A life without chapters needs no outline. */
const outlineOf = ({ title, chapters }: NonNullable<Profile["life"]>, sources: Profile["sources"]): Chapter[] =>
  chapters.length > 1 ? [{ id: "life", title: plain(title) }, ...chapters, ...(areListed(sources) ? [{ id: "sources", title: "Sources" }] : [])] : [];

/** Often there is a post already, before anybody has written the life. */
const Untold = ({ saint: { href, name, shortName, posts } }: { saint: Profile }) => (
  <Empty title="A life *still to be told*">
    <p>The story of {name} is still being gathered.</p>
    {posts.length > 0
      ? <Action href={`${href!}/stories`} arrow="right" tone="accent">Read a post about {shortName}</Action>
      : <Action href="/saints" arrow="right" tone="accent">Meet other saints</Action>}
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
