import { Fragment } from "react";
import { partsOf } from "@/lib/design/titles";

/** A title in two voices: <Lean>Keep Shama *with you*</Lean>. */
export function Lean({ children }: { children: string }) {
  return partsOf(children).map(({ text, leans }, index) => (leans ? <em key={index}>{text}</em> : <Fragment key={index}>{text}</Fragment>));
}
