import { ViewTransition, type ReactNode } from "react";

type Props = {
  /**
   * What it is a picture of. Both pages say the same, and each of them once. Below the fan on Saints everybody stands on a wall
   * as well, so the cards of a "fan" have a name of their own, and a saint's page answers to both.
   */
  of: "saint" | "fan" | "reading" | "print";
  slug: string;
  children: ReactNode;
};

/**
 * One picture on two pages. When somebody opens a cover, its picture moves to its place on the next page. Every link says
 * whose page it opens (components/actions/page-link.tsx), so only that picture moves. Whatever else both pages show
 * changes together with them. The movement itself is in styles/motion.css.
 */
export function Morph({ of, slug, children }: Props) {
  return <ViewTransition name={`${of}-${slug}`} share={{ [slug]: "morph", default: "none" }} default="none">{children}</ViewTransition>;
}
