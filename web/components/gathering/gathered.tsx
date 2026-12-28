import { Band } from "@/components/frame/band";
import { Part } from "@/components/frame/part";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Doors } from "@/components/shelves/doors";
import { People } from "@/components/shelves/people";
import { Told } from "@/components/shelves/told";
import { PrintWall } from "@/components/shelves/walls";
import { SectionHead } from "@/components/type/section-head";
import { kindsOf } from "@/lib/design/poster-label";
import type { Door, Gathering } from "@/lib/library/records";
import { partsOf } from "./parts";

type Props = {
  of: Gathering;
  /** The last part of the address, or nothing for the page itself. */
  segment?: string;
  /** A way in that only the page knows: the map, where a place is drawn on it. */
  door?: Door;
};

/** One part of a place or a tradition. Both have the same parts, and each part looks the same on both. */
export function Gathered({ of, segment, door }: Props) {
  const parts = partsOf(of);
  const part = parts.find((one) => one.segment === (segment ?? null));
  const { kind, href, name, text, sources, saints, moments, others, throughSaints, told, doors } = of;
  return (
    <>
      {!segment && <span className="page-top" />}
      {part?.what === "text" && (
        <Band width="reading">
          <SectionHead title={kind === "Place" ? "The *place*" : "The *tradition*"} />
          <Passages page={{ href, title: name, kind }}><Prose text={text!} initial level={3} /></Passages>
          <Sources sources={sources} level={3} />
        </Band>
      )}
      {/* Alone on its page, a saint needs no heading. */}
      {part?.what === "saints" && (parts.length > 1 ? <Part title="Saints"><People saints={saints} moments={moments} /></Part> : <Band label="Saints"><People saints={saints} moments={moments} /></Band>)}
      {part?.what === "others" && <Part title={kind === "Place" ? `Related *${part.label.toLowerCase()}*` : throughSaints ? "Places of its *saints*" : part.label}><PrintWall of={others} /></Part>}
      {part?.what === "stories" && <Part title={kindsOf(told)}><Told of={told} /></Part>}
      {part?.what === "experiences" && <Doors of={doors!} more={door} />}
    </>
  );
}
