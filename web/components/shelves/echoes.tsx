import { PageLink } from "@/components/actions/page-link";
import { Band } from "@/components/frame/band";
import { Morph } from "@/components/pictures/morph";
import { Poster, Promised } from "@/components/pictures/poster";
import { SectionHead } from "@/components/type/section-head";
import type { Echo } from "@/lib/library/records";
import { toWatch } from "@/lib/params";
import styles from "./echoes.module.css";

/**
 * What echoes a story or an essay, right below its text: another one as a small poster, and beside it what the two share. Each
 * poster stands alone with its words, so it says whom it is about. All of it is one link. Without an echo there is no band, so
 * no page has to ask first.
 */
export function Echoes({ of }: { of: Echo[] }) {
  if (!of.length) return null;
  return (
    <Band lined>
      <SectionHead title="Echoes" quiet />
      <ul className={styles.echoes}>
        {of.map(({ reading, words }) => (
          <li key={reading.href}>
            <PageLink href={reading.kind === "Film" ? toWatch(reading.href) : reading.href} className={styles.echo}>
              <Morph of="reading" slug={reading.slug}><Poster reading={reading} sizes="(width < 720px) 40vw, 10rem" inLink /></Morph>
              <span className={styles.words}>
                <span className="type-body">{words}</span>
                <span className={`type-action accent ${styles.promise}`}><Promised of={reading} /></span>
              </span>
            </PageLink>
          </li>
        ))}
      </ul>
    </Band>
  );
}
