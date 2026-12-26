import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gathered } from "@/components/gathering/gathered";
import { partParamsOf, partsOf } from "@/components/gathering/parts";
import { isDrawn, nameOfPlace } from "@/components/map/drawn";
import { getGathering, getPlace, getPlaces } from "@/lib/library";

export const generateStaticParams = async () => partParamsOf(await Promise.all((await getPlaces()).map(({ slug }) => getGathering("places", slug))));

export async function generateMetadata({ params }: PageProps<"/places/[slug]/[part]">): Promise<Metadata> {
  const { slug, part } = await params;
  const place = await getGathering("places", slug);
  return { title: place && partsOf(place).find(({ segment }) => segment === part)?.label };
}

/** Its saints, its traditions, what is told about it, and the ways into it, each at an address of its own. */
export default async function PlacePartPage({ params }: PageProps<"/places/[slug]/[part]">) {
  const { slug, part } = await params;
  const [place, gathering] = await Promise.all([getPlace(slug), getGathering("places", slug)]);
  if (!place || !gathering || !partsOf(gathering).some(({ segment }) => segment === part)) notFound();
  return <Gathered of={gathering} segment={part} door={isDrawn(place) ? { href: `/map#${slug}`, over: "Map", title: `See ${nameOfPlace(place).title} on the map` } : undefined} />;
}
