import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { plain } from "@/lib/design/titles";
import { getPilgrimage, getPilgrimages } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getPilgrimages());

export async function generateMetadata({ params }: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const pilgrimage = await getPilgrimage((await params).slug);
  return pilgrimage ? { title: plain(pilgrimage.title) } : {};
}

export default async function Page({ params }: PageProps<"/experiences/[slug]">) {
  const pilgrimage = await getPilgrimage((await params).slug);
  if (!pilgrimage) notFound();
  return <PageOpening title={pilgrimage.title} />;
}
