import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Film } from "@/components/pictures/film";
import { Morph } from "@/components/pictures/morph";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Lean } from "@/components/type/lean";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Film as FilmRecord, Story } from "@/lib/library";
import styles from "./to-watch.module.css";

/** The film, and what there is to know about it beside it. On a phone the film fills the screen, with its title on it, and the text comes up over it. */
export function ToWatch({ story, film }: { story: Story; film: FilmRecord }) {
  const { slug, href, title, kind, promise, text, saints, sources } = story;
  return (
    <div className={`page ${styles.watch}`}>
      <Morph of="reading" slug={slug}><div className={styles.film} style={vars({ "--ratio": film.still.width / film.still.height })}><Film film={film} title={plain(title)} fills /></div></Morph>
      <div className={styles.words} data-ground="paper">
        <div className={styles.name}>
          <p className="type-caps quiet">{promise}</p>
          <h1 className="type-hero"><Lean>{title}</Lean></h1>
        </div>
        <div className={styles.caption}>
          <Prose text={text} />
          <div className={styles.actions}>
            {saints.flatMap(({ slug: saint, href: page, shortName }) => (page ? <Action key={saint} href={page} tone="accent">Meet {shortName}</Action> : []))}
            <Save item={{ href, title, kind }} />
          </div>
          <Sources sources={sources} />
        </div>
      </div>
    </div>
  );
}
