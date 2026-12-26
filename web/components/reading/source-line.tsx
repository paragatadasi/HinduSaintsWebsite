import { Action } from "@/components/actions/action";
import type { Source } from "@/lib/library/schema";

/** Where somebody's words come from, in the line below them. */
export const SourceLine = ({ source: { title, href } }: { source: Source }) =>
  href ? <Action href={href} tone="accent" line><em>{title}</em></Action> : <p className="type-action accent"><em>{title}</em></p>;
