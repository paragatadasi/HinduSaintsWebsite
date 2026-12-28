import { Action } from "@/components/actions/action";
import { Cover } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { Lean } from "@/components/type/lean";
import { vars } from "@/lib/design/vars";
import type { Gathering, Saint } from "@/lib/library/records";
import { sentences } from "@/lib/library/text";
import { Introduced, Introduction } from "./introduced";

type Props = {
  saints: Saint[];
  /** What some of them did here. It says more on the page of a place than who they are in general. */
  moments?: Gathering["moments"];
};

/** Many covers stand closer together, or nobody would see the end of the wall. */
const MANY = 12;

/** The people of a place or a tradition, in the middle of the page. Most have only one or two, and these are introduced instead of lined up. */
export function People({ saints, moments = {} }: Props) {
  if (saints.length > 2) {
    return (
      <ul className="wall-middle" style={vars({ "--across": saints.length > MANY ? 6 : 4 })}>
        {saints.map((saint) => <li key={saint.slug}><Morph of="saint" slug={saint.slug}><Cover saint={saint} sizes="(width < 720px) 44vw, 19rem" /></Morph></li>)}
      </ul>
    );
  }
  return (
    <Introduced>
      {saints.map((saint) => {
        const moment = moments[saint.slug];
        const words = moment?.text ?? (saint.summary && sentences(saint.summary, saints.length > 1 ? 240 : 340));
        return (
          <Introduction
            key={saint.slug}
            sheet={<Morph of="saint" slug={saint.slug}><Cover saint={saint} sizes="(width < 720px) 66vw, 20rem" first /></Morph>}
            words={words ? <Lean>{words}</Lean> : undefined}
            action={saint.href && (
              <>
                {moment?.chapters.map(({ id, title }) => <Action key={id} href={`${saint.href}#${id}`} arrow="right" tone="accent">Read: {title}</Action>)}
                {!moment?.chapters.length && <Action href={saint.href} arrow="right" tone="accent">Meet {saint.shortName}</Action>}
              </>
            )}
          />
        );
      })}
    </Introduced>
  );
}
