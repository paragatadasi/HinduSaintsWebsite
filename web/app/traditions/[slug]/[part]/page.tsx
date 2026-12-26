import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gathered } from "@/components/gathering/gathered";
import { partParamsOf, partsOf } from "@/components/gathering/parts";
import { getGathering, getTraditions } from "@/lib/library";

export const generateStaticParams = async () => partParamsOf(await Promise.all((await getTraditions()).map(({ slug }) => getGathering("traditions", slug))));

export async function generateMetadata({ params }: PageProps<"/traditions/[slug]/[part]">): Promise<Metadata> {
  const { slug, part } = await params;
  const tradition = await getGathering("traditions", slug);
  return { title: tradition && partsOf(tradition).find(({ segment }) => segment === part)?.label };
}

/** Its saints, its places, what is told about it, and the ways into it, each at an address of its own. */
export default async function TraditionPartPage({ params }: PageProps<"/traditions/[slug]/[part]">) {
  const { slug, part } = await params;
  const tradition = await getGathering("traditions", slug);
  if (!tradition || !partsOf(tradition).some(({ segment }) => segment === part)) notFound();
  return <Gathered of={tradition} segment={part} />;
}
