import { Action } from "@/components/actions/action";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Lean } from "@/components/type/lean";
import { labelled } from "@/lib/design/poster-label";
import { vars } from "@/lib/design/vars";
import type { Reading, Told as ToldRecord } from "@/lib/library/records";
import { toWatch } from "@/lib/params";
import styles from "./told.module.css";

const WORDS = { Collection: "Collection: ", Story: "Read: ", Film: "Watch: ", Journal: "From the Journal · " };

/** What is told about a saint, a place or a tradition: two posters with a line about each, and the rest as links below them. */
export function Told({ of: { first, rest } }: { of: ToldRecord }) {
  return (
    <div className={styles.told}>
      <ul className={styles.first} style={vars({ "--count": first.length })}>
        {labelled(first).map((reading) => (
          <li key={reading.href} className={styles.reading}>
            <Morph of="reading" slug={reading.slug}><Poster reading={reading} sizes="(width < 720px) 44vw, 22rem" /></Morph>
            {/* A collection has no length, and the poster of a film says it. */}
            {(reading.kind === "Story" || reading.kind === "Journal") && <p className="type-caps accent">{reading.text.minutes} min read</p>}
            {reading.opening && <p className="type-body"><Lean>{reading.opening}</Lean></p>}
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <ul className={styles.rest} data-many={rest.length > 4 || undefined}>
          {rest.map(({ href, kind, title }) => <li key={href}><Action href={kind === "Film" ? toWatch(href) : href} tone="accent">{WORDS[kind]}<Lean>{title}</Lean></Action></li>)}
        </ul>
      )}
    </div>
  );
}

/** "Collections & stories", or whichever of the two there is. */
export function headOf({ first, rest }: ToldRecord) {
  const has = (...kinds: Array<Reading["kind"]>) => [...first, ...rest].some(({ kind }) => kinds.includes(kind));
  const told = has("Story", "Film") ? "Stories" : has("Journal") ? "Essays" : undefined;
  return has("Collection") ? (told ? `Collections & ${told.toLowerCase()}` : "Collections") : told!;
}
