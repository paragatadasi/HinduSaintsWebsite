import { TextLink } from "@/components/actions/text-link";
import type { Source } from "@/lib/library/schema";
import { Disclosure } from "./disclosure";
import styles from "./sources.module.css";

/** Where a text comes from. Every text that has sources ends with them. */
export function Sources({ sources }: { sources: Source[] }) {
  if (!sources.length) return null;
  return (
    <Disclosure title="Sources and further reading">
      <ul className={`type-body ${styles.sources}`}>
        {sources.map(({ title, href, note }) => (
          <li key={title + href}>
            {href ? <TextLink href={href}>{title}</TextLink> : title}
            {note && <p className="type-small quiet">{note}</p>}
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}
