import type { ReactNode } from "react";
import { Band } from "@/components/frame/band";
import { Entry } from "@/components/pictures/entry";
import { SectionHead } from "@/components/type/section-head";
import type { Line } from "@/lib/library/records";

type Props = {
  title: string;
  /** What stands at the other end of the title: a way to everything, for example. */
  tool?: ReactNode;
  lines: Line[];
};

/**
 * Anything at all, as quiet lines. For the end of a text, where nothing should be louder than what was just read. Without
 * any lines there is no band, so no page has to ask first.
 */
export function LineShelf({ title, tool, lines }: Props) {
  if (!lines.length) return null;
  return (
    <Band>
      <SectionHead title={title}>{tool}</SectionHead>
      <ul className="row">{lines.map((line) => <li key={line.href}><Entry {...line} /></li>)}</ul>
    </Band>
  );
}
