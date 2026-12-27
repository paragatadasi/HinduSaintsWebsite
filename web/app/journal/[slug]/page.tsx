import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { InvitesFeedback } from "@/components/feedback/invites-feedback";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Remember } from "@/components/frame/remember";
import { Slides } from "@/components/pictures/slides";
import { Outlined } from "@/components/reading/outlined";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Around } from "@/components/shelves/around";
import { DraftMark } from "@/components/states/draft-mark";
import { plain } from "@/lib/design/titles";
import { getEssay, getEssays } from "@/lib/library";
import { leadOf } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getEssays());

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const essay = await getEssay((await params).slug);
  if (!essay) return {};
  const { title, opening, picture } = essay;
  return { title: plain(title), description: opening, openGraph: shared(picture) };
}

/** An essay opens with its poster and the pages of its post, as a story does. Then nothing disturbs the text. */
export default async function EssayPage({ params }: PageProps<"/journal/[slug]">) {
  const essay = await getEssay((await params).slug);
  if (!essay) notFound();
  const { href, title, kind, text, slides, host, sources, draft } = essay;
  const item = { href, title, kind };
  return (
    <>
      <PosterOpening reading={essay} note={`${text.minutes} min read`} lead={leadOf(essay)}>
        {host?.sit && <Action href={host.sit} icon="flower" tone="accent">Sit with <em>{host.shortName}</em></Action>}
      </PosterOpening>
      {slides.length > 0 && <Band><Slides title="In *pictures*" slides={slides} /></Band>}
      <Band>
        <Outlined chapters={text.chapters} title="In this essay">
          <Passages page={item}><Prose text={text} initial /></Passages>
          <Save item={item} />
          <Sources sources={sources} />
        </Outlined>
      </Band>
      <Around of={essay} />
      <InvitesFeedback href={href} />
      <Remember reading={href} />
      {draft && <DraftMark />}
    </>
  );
}
