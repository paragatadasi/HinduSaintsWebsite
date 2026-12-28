import clsx from "clsx";
import { Band } from "@/components/frame/band";
import { Rail } from "@/components/movement/rail";
import { Entry } from "@/components/pictures/entry";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Lean } from "@/components/type/lean";
import { labelled } from "@/lib/design/poster-label";
import { getEssays, getLines, getStories } from "@/lib/library";
import { moreLike } from "@/lib/library/order";
import type { Essay } from "@/lib/library/records";
import styles from "./around.module.css";
import { Doors } from "./doors";
import { Echoes } from "./echoes";

const KINDS = { Story: "story", Film: "film", Journal: "essay", Collection: "collection" };

/**
 * The end of a story, a film or an essay: what echoes it, the way into the experience it speaks of or to the saint it tells of,
 * more of what it was like, and then quietly where it belongs and who is in it. Beside a film all of it stands in a column
 * (app/stories/[slug]/to-watch.tsx), and who is in it comes first, close to the few words about it.
 */
export async function Around({ of }: { of: Essay }) {
  const film = of.kind === "Film";
  const others = labelled(moreLike(of, [...await getStories(), ...await getEssays()]));
  const collections = { title: "Collected *in*", lines: await getLines(of.collections) };
  const people = { title: `In this *${KINDS[of.kind]}*`, lines: await getLines(of.saints) };
  const places = { title: "Places and *traditions*", lines: await getLines([...of.places, ...of.traditions]) };
  const columns = (film ? [people, places, collections] : [collections, people, places]).filter(({ lines }) => lines.length);

  const names = columns.length > 0 && (
    <Band>
      <div className={clsx(styles.around, film && styles.beside)}>
        {columns.map(({ title, lines }) => (
          <section key={title} className={styles.column}>
            <h2 className="type-chapter"><Lean>{title}</Lean></h2>
            <ul className={styles.lines}>{lines.map((line) => <li key={line.href}><Entry {...line} /></li>)}</ul>
          </section>
        ))}
      </div>
    </Band>
  );
  return (
    <>
      {film && names}
      <Echoes of={of.echoes} />
      {of.doors && !film && <Band width="full" label="Experience"><Doors of={of.doors} /></Band>}
      {others.length > 0 && (
        <Band lined>
          <Rail title="More like *this*" quiet>
            {others.map((reading) => <div key={reading.href} className={clsx(styles.poster, film && styles.beside)}><Morph of="reading" slug={reading.slug}><Poster reading={reading} /></Morph></div>)}
          </Rail>
        </Band>
      )}
      {!film && names}
    </>
  );
}
