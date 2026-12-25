import { Choices } from "@/components/actions/choices";
import { nameOfYear } from "@/components/map/years";
import { vars } from "@/lib/design/vars";
import styles from "./years.module.css";

type Props = {
  years: number[];
  /** 0 is all eras, 1 the first of the years. */
  stop: number;
  onStop: (stop: number) => void;
  /** How many places have somebody who was alive then. */
  places: number;
};

/** All eras, or one year. The slider stops wherever a life begins or ends, so every step shows somebody else. */
export function Years({ years, stop, onStop, places }: Props) {
  const year = stop ? nameOfYear(years[stop - 1]) : undefined;
  return (
    <div className={styles.years}>
      <Choices label="Eras" options={[{ label: "All eras", value: "all" }]} chosen={stop ? "" : "all"} onChoose={() => onStop(0)} />
      <div className={styles.line} style={vars({ "--at": stop / years.length })}>
        <input type="range" min={0} max={years.length} value={stop} aria-label="Alive in the year" aria-valuetext={year ?? "All eras"} onChange={(event) => onStop(Number(event.target.value))} />
        {year && <span className={`type-name ${styles.year}`} aria-hidden="true">{year}</span>}
        {marksFor(years).map(({ name, at }) => <span key={name} className={`type-small ${styles.mark}`} style={vars({ "--at": at })} aria-hidden="true">{name}</span>)}
      </div>
      <output className={`type-small quiet ${styles.note}`}>
        {year && `Saints of ${places === 1 ? "one place" : `${places} places`} were alive in ${year}, though perhaps elsewhere.`}
      </output>
    </div>
  );
}

/** The centuries below the line, as far apart as many or few lived in them. Of two that would touch, the later one stays. */
function marksFor(years: number[]) {
  const marks: Array<{ name: string; at: number }> = [];
  for (let century = 2000; century >= 1000; century -= 100) {
    const at = (years.filter((year) => year < century).length + 1) / years.length;
    if (at < (marks.at(-1)?.at ?? 1.1) - 0.13) marks.push({ name: String(century), at });
  }
  return marks;
}
