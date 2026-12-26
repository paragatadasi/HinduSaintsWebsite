import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Remember } from "@/components/frame/remember";
import { Around } from "@/components/shelves/around";
import { DraftMark } from "@/components/states/draft-mark";
import { plain } from "@/lib/design/titles";
import { getStories, getStory } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import { ToRead } from "./to-read";
import { ToWatch } from "./to-watch";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getStories());

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const story = await getStory((await params).slug);
  if (!story) return {};
  const { title, opening, picture } = story;
  return { title: plain(title), description: opening, openGraph: shared(picture) };
}

/** A poster promises "Read" or "Watch", and this is where the promise is kept. */
export default async function StoryPage({ params }: PageProps<"/stories/[slug]">) {
  const story = await getStory((await params).slug);
  if (!story) notFound();
  return (
    <>
      {story.film ? <ToWatch story={story} film={story.film} /> : <ToRead story={story} />}
      {/* The people of a film are already named beside it. */}
      <Around of={story.film ? { ...story, saints: [] } : story} people="In this *story*" />
      <Remember reading={story.href} />
      {story.draft && <DraftMark high={Boolean(story.film)} />}
    </>
  );
}
