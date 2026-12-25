import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import styles from "./notes.module.css";

/** What a reader should know about a sentence: another date, another telling. The marks in the text (Mark) lead here, the numbers back. */
export function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <aside aria-label="Notes" className={`type-small ${styles.notes}`}>
      {notes.map((note, index) => (
        <p key={index} id={`note-${index + 1}`} className={styles.note}>
          <PageLink href={`#mark-${index + 1}`} aria-label={`Note ${index + 1}, back to the text`} className={styles.number}>{index + 1}</PageLink>
          <span><Lean>{note}</Lean></span>
        </p>
      ))}
    </aside>
  );
}

/** The small number in a text. */
export const Mark = ({ note }: { note: string }) => <PageLink href={`#note-${note}`} id={`mark-${note}`} aria-label={`Note ${note}`} className={styles.mark}>{note}</PageLink>;
