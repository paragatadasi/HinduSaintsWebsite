import type { Metadata } from "next";
import { Picture } from "@/components/pictures/picture";
import { getLilies } from "@/components/water/lilies";
import { placeOf } from "@/lib/design/sitting";
import { getArt, getSaints } from "@/lib/library";
import { Pond } from "./pond";

export const metadata: Metadata = {
  title: "The Lotus Pond",
  description: "Each lotus is a saint. Choose one, and sit with them."
};

/** The list of names has the short ones, so they stand where somebody looks for them: Srila Prabhupada under P. */
const filed = (name: string) => name.replace(/^(?:Sri|Srila|Swami|Bhagavan|Paramahansa)\s+/, "");

/** Water in the light of day. On it lies a lotus for everybody who can be sat with, and leads there. Whoever has a painted place comes first. */
export default async function LotusPondPage() {
  const saints = (await getSaints()).toSorted((one, other) => Number(Boolean(placeOf(other.slug))) - Number(Boolean(placeOf(one.slug))));
  const [wide, tall] = [await getArt("/art/pond/water-wide.webp"), await getArt("/art/pond/water-tall.webp")];
  return (
    <Pond
      saints={saints.flatMap(({ slug, sit, shortName, name, alsoKnownAs }) => (sit ? [{ slug, sit, name: shortName, sortName: filed(shortName), names: [name, ...alsoKnownAs] }] : []))}
      lilies={await getLilies()}
      water={{
        wide: [0, 100].map((x) => <Picture key={x} of={{ ...wide, focus: { x, y: 50 } }} fill sizes="max(100vw, 160vh)" decorative />),
        tall: [0, 100].map((y) => <Picture key={y} of={{ ...tall, focus: { x: 50, y } }} fill sizes="110vw" decorative />)
      }}
    >
      <h1 className="type-title">The Lotus <em>Pond</em></h1>
      <p className="type-body accent"><em>Each lotus is a saint.</em></p>
    </Pond>
  );
}
