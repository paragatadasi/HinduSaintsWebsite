import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { getSaint, getSaints } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getSaints());

export async function generateMetadata({ params }: PageProps<"/sit/[slug]">): Promise<Metadata> {
  const saint = await getSaint((await params).slug);
  return saint ? { title: `Sit with ${saint.shortName}` } : {};
}

export default async function Page({ params }: PageProps<"/sit/[slug]">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  return <PageOpening title={saint.name} />;
}
