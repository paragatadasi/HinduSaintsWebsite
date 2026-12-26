import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Save } from "@/components/actions/save";
import { InvitesFeedback } from "@/components/feedback/invites-feedback";
import { PrintOpening } from "@/components/frame/print-opening";
import { Ribbon } from "@/components/frame/ribbon";
import { partsOf } from "@/components/gathering/parts";
import { DraftMark } from "@/components/states/draft-mark";
import { getGathering, getTradition } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { shared } from "@/lib/share";

export const ensureStatic = "navigation";

export async function generateMetadata({ params }: LayoutProps<"/traditions/[slug]">): Promise<Metadata> {
  const tradition = await getTradition((await params).slug);
  if (!tradition) return {};
  const { name, summary, picture } = tradition;
  return { title: { default: name, template: `%s · ${name}` }, description: summary && firstWords(summary), openGraph: shared(picture) };
}

/** The opening of a tradition and its ribbon, the same for all of its parts. */
export default async function TraditionLayout({ params, children }: LayoutProps<"/traditions/[slug]">) {
  const { slug } = await params;
  const [tradition, gathering] = await Promise.all([getTradition(slug), getGathering("traditions", slug)]);
  if (!tradition || !gathering) notFound();
  const { href, name, over, ground, picture, summary, draft } = tradition;
  return (
    <>
      <PrintOpening slug={slug} title={name} ground={ground} picture={picture} among={{ href: "/traditions", words: "Traditions" }} over={over} lead={summary}>
        <Save item={{ href, title: name, kind: "Tradition" }} />
      </PrintOpening>
      <Ribbon base={href} label={`About ${name}`} parts={partsOf(gathering)}>{children}</Ribbon>
      <InvitesFeedback href={href} />
      {draft && <DraftMark />}
    </>
  );
}
