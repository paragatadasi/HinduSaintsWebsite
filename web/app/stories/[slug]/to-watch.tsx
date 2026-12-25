import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Film } from "@/components/pictures/film";
import { Morph } from "@/components/pictures/morph";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { ReadingShelf } from "@/components/shelves/shelf";
import { Lean } from "@/components/type/lean";
import { plain } from "@/lib/design/titles";
import { getStories, type Film as FilmRecord, type Story } from "@/lib/library";
import styles from "./to-watch.module.css";

/** The film first, and what there is to know about it beside it. */
export async function ToWatch({ story, film }: { story: Story; film: FilmRecord }) {
  const { slug, href, title, kind, promise, text, picture, saints, source } = story;
  const others = (await getStories()).filter((other) => other.film && other.slug !== slug);
  return (
    <>
      <div className={`page ${styles.watch}`}>
        <Morph of="reading" slug={slug}><div className={styles.film}><Film film={film} title={plain(title)} poster={picture} /></div></Morph>
        <div className={styles.caption}>
          <p className="type-caps quiet">{promise}</p>
          <h1 className="type-hero"><Lean>{title}</Lean></h1>
          <Prose text={text} />
          <div className={styles.actions}>
            {saints.flatMap(({ slug: saint, href: page, shortName }) => (page ? <Action key={saint} href={page} tone="accent">Meet {shortName}</Action> : []))}
            <Save item={{ href, title, kind }} />
          </div>
          <Sources sources={source ? [source] : []} />
        </div>
      </div>
      <ReadingShelf title="More to *watch*" readings={others} tool={<Action href="/stories#watch" arrow="right">All films</Action>} />
    </>
  );
}
