import { Action } from "@/components/actions/action";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Print } from "@/components/pictures/print";
import { Lean } from "@/components/type/lean";
import { vars } from "@/lib/design/vars";
import type { Place, Reading, Tradition } from "@/lib/library/records";
import { Introduced, Introduction } from "./introduced";
import { Names } from "./names";

const KINDS = { Story: "Story", Film: "Watch", Journal: "Essay", Collection: "Collection" };

/** The essays, stories and films of a collection, as posters. Beside each other they say what they are, not whom they are about. */
export const PosterWall = ({ of }: { of: Reading[] }) => (
  <ul className="wall-middle">{of.map((reading) => <li key={reading.href}><Morph of="reading" slug={reading.slug}><Poster reading={{ ...reading, over: KINDS[reading.kind] }} sizes="(width < 720px) 44vw, 19rem" /></Morph></li>)}</ul>
);

/**
 * Places and traditions in the middle of the page, as prints. One or two are introduced instead, with what they are. Those
 * nobody has painted yet stand below them by name.
 */
export function PrintWall({ of }: { of: Array<Place | Tradition> }) {
  const [pictured, others] = [of.filter(({ picture }) => picture), of.filter(({ picture }) => !picture)];
  return (
    <>
      {pictured.length > 0 && <Prints of={pictured} />}
      {others.length > 0 && <Names of={others} />}
    </>
  );
}

function Prints({ of }: { of: Array<Place | Tradition> }) {
  const prints = of.map(({ href, name, ground, picture, summary, ...record }) => ({
    print: { href, title: name, ground, picture, ...("scope" in record ? { over: record.region, action: "Visit" } : { over: record.over, action: "Explore" }) },
    summary
  }));
  if (prints.length > 2) return <ul className="wall-middle" style={vars({ "--across": 3 })}>{prints.map(({ print }) => <li key={print.href}><Print {...print} sizes="(width < 720px) 44vw, 25rem" /></li>)}</ul>;
  return (
    <Introduced>
      {prints.map(({ print, summary }) => (
        <Introduction
          key={print.href}
          sheet={<Print {...print} />}
          words={summary ? <Lean>{summary}</Lean> : undefined}
          action={<Action href={print.href} arrow="right" tone="accent">{print.action} {print.title}</Action>}
        />
      ))}
    </Introduced>
  );
}
