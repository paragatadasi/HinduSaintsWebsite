import { Action } from "@/components/actions/action";
import { Cover } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { Lean } from "@/components/type/lean";
import type { Saint } from "@/lib/library/records";
import { sentences } from "@/lib/library/text";
import { Introduced, Introduction } from "./introduced";
import { SaintShelf } from "./shelf";

type Props = {
  saints: Saint[];
  /** When the page shows no picture before them, theirs is loaded at once. */
  first?: boolean;
};

/** The people of a place or a tradition. Most have only one or two, and these are introduced instead of lined up. */
export function People({ saints, first }: Props) {
  if (saints.length > 2) return <SaintShelf title="*Saints*" saints={saints} />;
  if (!saints.length) return null;
  return (
    <Introduced label="Saints">
      {saints.map((saint, index) => (
        <Introduction
          key={saint.slug}
          sheet={<Morph of="saint" slug={saint.slug}><Cover saint={saint} sizes="(width < 720px) 66vw, 20rem" first={first && index === 0} /></Morph>}
          words={saint.summary ? <Lean>{sentences(saint.summary, saints.length > 1 ? 240 : 340)}</Lean> : undefined}
          action={saint.href ? <Action href={saint.href} arrow="right" tone="accent">Meet {saint.shortName}</Action> : undefined}
        />
      ))}
    </Introduced>
  );
}
