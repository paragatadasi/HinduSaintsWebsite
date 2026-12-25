import { ViewTransition, type ReactNode } from "react";

/**
 * One picture on two pages. When somebody opens a cover, its picture moves to its place on the next page. Both get the
 * same name, and a name is used once on a page. The movement itself is in styles/motion.css.
 */
export function Morph({ name, children }: { name: string; children: ReactNode }) {
  return <ViewTransition name={name} share="morph" default="none">{children}</ViewTransition>;
}
