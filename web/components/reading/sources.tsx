import clsx from "clsx";
import { TextLink } from "@/components/actions/text-link";
import { Lean } from "@/components/type/lean";
import type { Source } from "@/lib/library/schema";
import { areListed } from "@/lib/sources";
import { SourceList } from "./source-list";
import styles from "./sources.module.css";

/** Where a text comes from. Every text that has sources ends with them. The post a story comes from and the credit of its picture are only two quiet lines. */
export function Sources({ sources, level = 2 }: { sources: Source[]; level?: 2 | 3 }) {
  if (!sources.length) return null;
  if (!areListed(sources)) {
    return (
      <div className={`type-small quiet ${styles.few}`}>
        {sources.map((source) => <p key={source.title + source.href}><em>{source.part ?? "Source"}: <Title of={source} /></em>{source.note && <>. <Lean>{source.note}</Lean></>}</p>)}
      </div>
    );
  }
  const Heading = `h${level}` as const;
  return (
    <section id="sources" aria-labelledby="sources-title" className={styles.sources}>
      <Heading id="sources-title" className="type-chapter">Sources</Heading>
      <SourceList count={sources.length}>
        <ul className={clsx(styles.list, sources.every(({ part }) => part) && styles.inColumns)}>
          {sources.map((source) => (
            <li key={source.title + source.href} className={styles.source}>
              {source.part && <p className={`type-caps quiet ${styles.part}`}>{source.part}</p>}
              <div className={styles.about}>
                <p className="type-body"><Title of={source} /></p>
                {source.by && <p className="type-small quiet"><em>{source.by}</em></p>}
                {source.note && <p className="type-small"><Lean>{source.note}</Lean></p>}
              </div>
            </li>
          ))}
        </ul>
      </SourceList>
    </section>
  );
}

const Title = ({ of: { title, href } }: { of: Source }) => (href ? <TextLink href={href}>{title}</TextLink> : title);
