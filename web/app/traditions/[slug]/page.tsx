import { notFound } from "next/navigation";
import { Gathered } from "@/components/gathering/gathered";
import { getGathering, getTraditions } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const generateStaticParams = async () => paramsOf(await getTraditions());

/** The first part of a tradition: what is told about it, or else its saints. Most have a name and a few people. */
export default async function TraditionPage({ params }: PageProps<"/traditions/[slug]">) {
  const tradition = await getGathering("traditions", (await params).slug);
  if (!tradition) notFound();
  return <Gathered of={tradition} />;
}
