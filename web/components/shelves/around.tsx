import { Band } from "@/components/frame/band";
import { Entry } from "@/components/pictures/entry";
import { Lean } from "@/components/type/lean";
import { vars } from "@/lib/design/vars";
import { getLines } from "@/lib/library";
import type { Around as Named, Line, Reading } from "@/lib/library/records";
import styles from "./around.module.css";

type Props = {
  of: Named & { echoes: Line[]; collections?: Reading[] };
  /** What its people are called: "In this *story*". */
  people: string;
};

/** The end of a story or an essay: what answers it, who is in it, and where it belongs. Quieter than the text above. */
export async function Around({ of: { echoes, collections = [], saints, places, traditions }, people }: Props) {
  const columns = [
    [{ title: "Echoes", lines: echoes }, { title: "Collected *in*", lines: await getLines(collections) }],
    [{ title: people, lines: await getLines(saints) }],
    [{ title: "Places and *traditions*", lines: await getLines([...places, ...traditions]) }]
  ].map((groups) => groups.filter(({ lines }) => lines.length)).filter((groups) => groups.length);
  if (!columns.length) return null;
  return (
    <Band>
      <div className={styles.around} style={vars({ "--columns": columns.length })}>
        {columns.map((groups) => (
          <div key={groups[0].title} className={styles.column}>
            {groups.map(({ title, lines }) => (
              <section key={title} className={styles.group}>
                <h2 className="type-heading"><Lean>{title}</Lean></h2>
                <ul className={styles.lines}>{lines.map((line) => <li key={line.href}><Entry {...line} /></li>)}</ul>
              </section>
            ))}
          </div>
        ))}
      </div>
    </Band>
  );
}
