import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { getTradition, getTraditions } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getTraditions());

export async function generateMetadata({ params }: PageProps<"/traditions/[slug]">): Promise<Metadata> {
  const tradition = await getTradition((await params).slug);
  return tradition ? { title: tradition.name } : {};
}

export default async function Page({ params }: PageProps<"/traditions/[slug]">) {
  const tradition = await getTradition((await params).slug);
  if (!tradition) notFound();
  return <PageOpening title={tradition.name} />;
}
