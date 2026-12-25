import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { getPlace, getPlaces } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getPlaces());

export async function generateMetadata({ params }: PageProps<"/places/[slug]">): Promise<Metadata> {
  const place = await getPlace((await params).slug);
  return place ? { title: place.name } : {};
}

export default async function Page({ params }: PageProps<"/places/[slug]">) {
  const place = await getPlace((await params).slug);
  if (!place) notFound();
  return <PageOpening title={place.name} />;
}
