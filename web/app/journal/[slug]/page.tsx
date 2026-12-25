import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { plain } from "@/lib/design/titles";
import { getEssay, getEssays } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getEssays());

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const essay = await getEssay((await params).slug);
  return essay ? { title: plain(essay.title) } : {};
}

export default async function Page({ params }: PageProps<"/journal/[slug]">) {
  const essay = await getEssay((await params).slug);
  if (!essay) notFound();
  return <PageOpening title={essay.title} />;
}
