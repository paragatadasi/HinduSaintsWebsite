import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Lean } from "@/components/type/lean";
import { mixedFrom } from "@/lib/design/assortment";
import { kindsOf, labelled } from "@/lib/design/poster-label";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Reading, Told as ToldRecord } from "@/lib/library/records";
import { PosterDeck } from "./poster-deck";
import styles from "./told.module.css";

/** With fewer than this, all posters are in sight at once, each with its line. */
const ROW = 3;

/**
 * What is told about a saint, a place or a tradition: collections, stories, films and essays, all as posters. Many of them stand
 * in the same endless row as the stories on Home, mixed by colour, and the line below is about the one in front.
 */
export function Told({ of }: { of: ToldRecord[] }) {
  const readings = labelled(of);
  if (readings.length >= ROW) {
    return <PosterDeck label={kindsOf(of)} one="one" posters={mixedFrom(readings).map((reading) => ({ key: reading.href, name: plain(reading.title), card: <Card of={reading} />, line: <Line of={reading} /> }))} />;
  }
  return (
    <ul className={styles.told} style={vars({ "--count": readings.length })}>
      {readings.map((reading) => <li key={reading.href} className={styles.reading}><Card of={reading} sizes="(width < 720px) 44vw, 22rem" /><Line of={reading} /></li>)}
    </ul>
  );
}

const Card = ({ of, sizes }: { of: Reading; sizes?: string }) => <Morph of="reading" slug={of.slug}><Poster reading={of} sizes={sizes} /></Morph>;

/** How long it takes to read, and how it begins. A collection has no length, and the poster of a film says it. */
const Line = ({ of: { kind, text, opening } }: { of: ToldRecord }) => (
  <div className={styles.line}>
    {(kind === "Story" || kind === "Journal") && <p className="type-caps accent">{text.minutes} min read</p>}
    {opening && <p className="type-body"><Lean>{opening}</Lean></p>}
  </div>
);
