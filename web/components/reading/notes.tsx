import { PageLink } from "@/components/actions/page-link";
import { TextLink } from "@/components/actions/text-link";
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
          <span><Words of={note} /></span>
        </p>
      ))}
    </aside>
  );
}

/** A note may lead to the page it speaks of: [Indian Review](https://…). */
const LINK = /(\[[^\]]+\]\((?:https?:\/)?\/[^)\s]+\))/;

function Words({ of }: { of: string }) {
  return of.split(LINK).map((part, index) => {
    const [, words, href] = (index % 2 && /^\[(.+)\]\((.+)\)$/.exec(part)) || [];
    if (!href) return <Lean key={index}>{part}</Lean>;
    return <TextLink key={index} href={href}>{words.includes("*") ? <Lean>{words}</Lean> : words}</TextLink>;
  });
}

/** The small number in a text. */
export const Mark = ({ note }: { note: string }) => <PageLink href={`#note-${note}`} id={`mark-${note}`} aria-label={`Note ${note}`} className={styles.mark}>{note}</PageLink>;
