import type { ReactNode } from "react";
import { Icon } from "@/components/icon";

/** To another website. It opens beside this one, so nobody loses their place, and the arrow says so beforehand. */
export const OutLink = ({ href, className, children }: { href: string; className: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={className}>{children}<Icon name="arrow-out" label="opens in a new tab" /></a>
);

export const isElsewhere = (href: string) => /^https?:/.test(href);
