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
import { getSaint } from "@/lib/library";
import styles from "./life.module.css";

/** The life of a saint, with words they really said and the sources of both. */
export default async function LifePage({ params }: PageProps<"/saints/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  const { slug, name, shortName, life, words, gallery, sources } = saint;
  if (!life) {
    return (
      <Empty title="A life *still to be told*">
        <p>We know {name} by name and portrait. The story is still being gathered.</p>
        <Action href="/saints" arrow="right" tone="accent">Meet other saints</Action>
      </Empty>
    );
  }

  // The first words stand where the text takes a breath: before its first chapter, or after a text without chapters.
  const [opening, chapters] = splitAtFirstChapter(life.markdown);
  const [first, ...others] = words;
  return (
    <>
      <Band label={`The life of ${name}`} id="life">
        <div className={styles.life}>
          <aside className={styles.outline}><Outline chapters={life.chapters} /></aside>
          <div className={styles.text}>
            <SectionHead title={life.title} />
            <Passages page={{ href: `/saints/${slug}`, title: name, kind: "Saint" }}>
              <div className={styles.parts}>
                {opening && <Prose text={{ ...life, markdown: opening }} initial />}
                {first && <PullQuote words={first} by={shortName} />}
                {chapters && <Prose text={{ ...life, markdown: chapters }} level={3} />}
                {others.map((more) => <PullQuote key={more.text} words={more} by={shortName} />)}
              </div>
            </Passages>
            <Sources sources={sources} />
          </div>
        </div>
      </Band>
      {gallery.length > 0 && <Band><Gallery title="In *pictures*" name={name} pictures={gallery} /></Band>}
    </>
  );
}

function splitAtFirstChapter(markdown: string) {
  const start = markdown.search(/^## /m);
  return start < 0 ? [markdown, ""] : [markdown.slice(0, start).trim(), markdown.slice(start)];
}
