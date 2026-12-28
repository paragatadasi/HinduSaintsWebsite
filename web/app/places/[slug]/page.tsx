import { notFound } from "next/navigation";
import { Gathered } from "@/components/gathering/gathered";
import { getGathering, getPlaces } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const generateStaticParams = async () => paramsOf(await getPlaces());

/** The first part of a place: what is told about it, or else its saints. Most have a name and one person, and end there. */
export default async function PlacePage({ params }: PageProps<"/places/[slug]">) {
  const place = await getGathering("places", (await params).slug);
  if (!place) notFound();
  return <Gathered of={place} />;
}
