import { Children, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import styles from "./out-link.module.css";

/** To another website. It opens beside this one, so nobody loses their place, and the arrow says so beforehand. */
export function OutLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const arrow = <Icon name="arrow-out" label="opens in a new tab" />;
  const words = Children.toArray(children);
  const end = words.at(-1);
  // In a sentence the arrow stays with the last word.
  const [, before, last] = (typeof end === "string" && end.match(/^(.*\s)?(\S+)\s*$/s)) || [];
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {last ? <>{words.slice(0, -1)}{before}<span className={styles.last}>{last}{arrow}</span></> : <>{children}{arrow}</>}
    </a>
  );
}

export const isElsewhere = (href: string) => /^https?:/.test(href);
