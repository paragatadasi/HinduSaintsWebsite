import type { Metadata } from "next";
import { Picture } from "@/components/pictures/picture";
import { getLilies } from "@/components/water/lilies";
import { FLOWERS } from "@/lib/design/pond";
import { getArt, pickSaints } from "@/lib/library";
import { Pond } from "./pond";

export const metadata: Metadata = {
  title: "The Lotus Pond",
  description: "Each lotus is a saint. Choose one, and sit with them."
};

/** Water in the light of day. On it lies a lotus for each of a few saints, and leads to the place where somebody can sit with them. */
export default async function LotusPondPage() {
  const saints = await pickSaints(FLOWERS.map(({ slug }) => slug));
  const [wide, tall] = [await getArt("/art/pond/water-wide.webp"), await getArt("/art/pond/water-tall.webp")];
  return (
    <Pond
      saints={saints.filter(({ href }) => href).map(({ slug, shortName, sortName, name, alsoKnownAs }) => ({ slug, name: shortName, sortName, names: [name, ...alsoKnownAs] }))}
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
