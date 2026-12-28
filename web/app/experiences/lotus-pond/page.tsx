import type { Metadata } from "next";
import { printOfPond } from "@/components/landscape/needs";
import { Picture } from "@/components/pictures/picture";
import { getLilies } from "@/components/water/lilies";
import { PAINTED } from "@/components/water/scene";
import { placeOf } from "@/lib/design/sitting";
import { getArt, getSaints } from "@/lib/library";
import { shared } from "@/lib/share";
import { Pond } from "./pond";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "The Lotus Pond",
  description: "Each lotus is a saint. Choose one, and sit with them.",
  openGraph: await shared("lotus-pond")
});

/** The list of names has the short ones, so they stand where somebody looks for them: Srila Prabhupada under P. */
const filed = (name: string) => name.replace(/^(?:Sri|Srila|Swami|Bhagavan|Paramahansa)\s+/, "");

/** Water in the light of day. On it lies a lotus for everybody who can be sat with, and leads there. Whoever has a painted place comes first. */
export default async function LotusPondPage() {
  const saints = (await getSaints()).toSorted((one, other) => Number(Boolean(placeOf(other.slug))) - Number(Boolean(placeOf(one.slug))));
  const [wide, tall] = await Promise.all([getArt(PAINTED.wide.src), getArt(PAINTED.tall.src)]);
  return (
    <Pond
      saints={saints.flatMap(({ slug, sit, shortName, name, alsoKnownAs }) => (sit ? [{ slug, sit, name: shortName, sortName: filed(shortName), names: [name, ...alsoKnownAs] }] : []))}
      lilies={await getLilies()}
      water={{
        wide: [0, 100].map((x) => <Picture key={x} of={{ ...wide, focus: { x, y: 50 } }} fill sizes={PAINTED.wide.sizes} decorative />),
        tall: [0, 100].map((y) => <Picture key={y} of={{ ...tall, focus: { x: 50, y } }} fill sizes={PAINTED.tall.sizes} decorative />)
      }}
      print={await printOfPond()}
    >
      <h1 className="type-title">The Lotus <em>Pond</em></h1>
      <p className="type-body accent" data-line><em>Each lotus is a saint.</em></p>
    </Pond>
  );
}
