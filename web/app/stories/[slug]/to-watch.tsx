import { Action } from "@/components/actions/action";
import { PageTools } from "@/components/actions/page-tools";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Film, PlaySign } from "@/components/pictures/film";
import { Morph } from "@/components/pictures/morph";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Around } from "@/components/shelves/around";
import { Doors } from "@/components/shelves/doors";
import { Lean } from "@/components/type/lean";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Film as FilmRecord, Story } from "@/lib/library";
import { sourcesOf } from "@/lib/sources";
import styles from "./to-watch.module.css";

/**
 * The page of a film has two sides. The film stays on the left, on a pale tone of its poster, where a large plain sun in the
 * full colour comes up behind it, while everything there is to know about it goes by on the right. On a phone the film fills
 * the screen, with its title on it, and the text comes up over it.
 */
export function ToWatch({ story, film }: { story: Story; film: FilmRecord }) {
  const { slug, href, title, kind, promise, ground, text, doors } = story;
  return (
    <>
      {/* A link to the film shows its page from the top. The film itself moves with the page, and is nothing to aim at. */}
      <div id="watch" className={styles.watch}>
        <div className={styles.first}>
          <div className={styles.side} data-ground={ground}>
            <div className={styles.stay} style={vars({ "--ratio": film.still.width / film.still.height })}>
              <Morph of="reading" slug={slug}><div className={styles.film}><Film film={film} title={plain(title)} fills /></div></Morph>
            </div>
          </div>
          <div className={styles.words} data-ground="paper">
            <div className={styles.name}>
              <span className={styles.sign} aria-hidden><PlaySign /></span>
              <p className="type-caps quiet">{promise}</p>
              <h1 className="type-hero"><Lean>{title}</Lean></h1>
            </div>
            <div className={styles.caption}>
              <Prose text={text} />
              <PageTools href={href}>
                <Action href="/stories#watch" line>More to watch</Action>
                <Save item={{ href, title, kind }} />
              </PageTools>
              <Sources sources={sourcesOf(story)} />
            </div>
          </div>
        </div>
        <div className={styles.around}><Around of={story} /></div>
      </div>
      {doors && <Band width="full" label="Experience" joined><Doors of={doors} /></Band>}
    </>
  );
}
