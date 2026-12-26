import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Save } from "@/components/actions/save";
import { InvitesFeedback } from "@/components/feedback/invites-feedback";
import { PrintOpening } from "@/components/frame/print-opening";
import { Ribbon } from "@/components/frame/ribbon";
import { partsOf } from "@/components/gathering/parts";
import { isDrawn, nameOfPlace, shapeOfPlace, spotOfPlace } from "@/components/map/drawn";
import { PlaceMap } from "@/components/map/place-map";
import { DraftMark } from "@/components/states/draft-mark";
import { getGathering, getPlace, getPlaces } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { shared } from "@/lib/share";

export const ensureStatic = "navigation";

export async function generateMetadata({ params }: LayoutProps<"/places/[slug]">): Promise<Metadata> {
  const place = await getPlace((await params).slug);
  if (!place) return {};
  const { name, summary, picture } = place;
  return { title: { default: name, template: `%s · ${name}` }, description: summary && firstWords(summary), openGraph: shared(picture) };
}

/** The opening of a place and its ribbon, the same for all of its parts. Without a print, the map is the picture. Without either, words are enough. */
export default async function PlaceLayout({ params, children }: LayoutProps<"/places/[slug]">) {
  const { slug } = await params;
  const [place, gathering] = await Promise.all([getPlace(slug), getGathering("places", slug)]);
  if (!place || !gathering) notFound();
  const { href, scope, ground, picture, summary, draft } = place;
  const { title, region } = nameOfPlace(place);
  const others = picture || !isDrawn(place) ? [] : (await getPlaces()).flatMap((other) => (other.slug === slug ? [] : spotOfPlace(other) ?? []));
  return (
    <>
      <PrintOpening
        slug={slug}
        title={title}
        ground={ground}
        picture={picture}
        instead={isDrawn(place) && <PlaceMap slug={slug} spot={spotOfPlace(place)} shape={shapeOfPlace(place)} others={others} />}
        among={{ href: isDrawn(place) ? `/map#${slug}` : "/map", words: "Map" }}
        over={scope === "state" ? "India" : region}
        lead={summary}
      >
        <Save item={{ href, title, kind: "Place" }} />
      </PrintOpening>
      <Ribbon base={href} label={`About ${title}`} parts={partsOf(gathering)}>{children}</Ribbon>
      <InvitesFeedback href={href} />
      {draft && <DraftMark />}
    </>
  );
}
