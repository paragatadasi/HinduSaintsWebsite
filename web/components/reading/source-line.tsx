import { TextLink } from "@/components/actions/text-link";
import type { Source } from "@/lib/library/schema";
import styles from "./source-line.module.css";

/** Where somebody's words come from, in the line below them. A long one breaks in its middle, and the arrow stays with its last word. */
export const SourceLine = ({ source: { title, href } }: { source: Source }) => (
  <p className={`type-action ${styles.source}`}><em>{href ? <TextLink href={href}>{title}</TextLink> : title}</em></p>
);
