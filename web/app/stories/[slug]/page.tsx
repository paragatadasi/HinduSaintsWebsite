import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { plain } from "@/lib/design/titles";
import { getStory, getStories } from "@/lib/library";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getStories());

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const story = await getStory((await params).slug);
  return story ? { title: plain(story.title) } : {};
}

export default async function Page({ params }: PageProps<"/stories/[slug]">) {
  const story = await getStory((await params).slug);
  if (!story) notFound();
  return <PageOpening title={story.title} />;
}
