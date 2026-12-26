import type { RibbonPart } from "@/components/frame/ribbon";
import type { Gathering } from "@/lib/library/records";

export type GatheringPart = RibbonPart & { what: "text" | "saints" | "others" | "stories" | "experiences" };

/** The parts of a place or a tradition that have something in them. The first one is the page itself, at its own address. */
export function partsOf({ kind, text, saints, others, told, doors }: Gathering): GatheringPart[] {
  const isPlace = kind === "Place";
  const parts: GatheringPart[] = [];
  if (text) parts.push({ what: "text", segment: null, label: isPlace ? "The place" : "The tradition", icon: isPlace ? "temple" : "lamp" });
  if (saints.length) parts.push({ what: "saints", segment: "saints", label: "Saints", icon: "saint" });
  if (others.length) parts.push({ what: "others", ...(isPlace ? { segment: "traditions", label: others.length > 1 ? "Traditions" : "Tradition", icon: "lamp" } : { segment: "places", label: "Places", icon: "temple" }) });
  if (told.first.length) parts.push({ what: "stories", segment: "stories", label: "Stories", icon: "stories" });
  if (doors) parts.push({ what: "experiences", segment: "experiences", label: "Experiences", icon: "experiences" });
  return parts.map((part, index) => (index ? part : { ...part, segment: null }));
}

/** The addresses of all parts that have one of their own, for `generateStaticParams`. Next wants at least one (lib/params.ts). */
export function partParamsOf(gatherings: Array<Gathering | undefined>) {
  const addresses = gatherings.flatMap((gathering) => (gathering ? partsOf(gathering).flatMap(({ segment }) => (segment ? [{ slug: gathering.slug, part: segment }] : [])) : []));
  return addresses.length ? addresses : [{ slug: "nothing-yet", part: "nothing-yet" }];
}
