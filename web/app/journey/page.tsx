import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { choices } from "@/lib/design/choices";
import { getCollections, getEssays, getLines, getNetwork, getPilgrimages, getSaints, getStories } from "@/lib/library";
import { Trail, type Person } from "./trail";

export const metadata: Metadata = { title: "My Journey", robots: { index: false } };

export default async function JourneyPage() {
  if (!choices.journey) notFound();
  const [saints, network, stories, essays, collections, pilgrimages] = await Promise.all([getSaints(), getNetwork(), getStories(), getEssays(), getCollections(), getPilgrimages()]);
  const readings = [...stories, ...essays, ...collections];
  const [lines, [begin]] = await Promise.all([getLines(readings), getLines(stories.filter(({ slug }) => slug === "the-parable-of-the-homa-bird"))]);
  // Some people have no profile, but stand between two who have one.
  const people = [...saints, ...network.saints].map(({ slug, name, shortName, href, ground, portrait, dates }): [string, Person] => [slug, { slug, name, shortName, href, ground, portrait, dates }]);
  return (
    <>
      <PageOpening title="My *Journey*" lead="What you save and whom you meet stays here until you close this tab." />
      <Trail
        people={Object.fromEntries(people)}
        lines={Object.fromEntries(lines.map((line) => [line.href, line]))}
        web={{
          relations: network.relations.map(({ between, account }) => ({ between, account })),
          readings: readings.map(({ href, saints: named }) => ({ href, saints: named.map(({ slug }) => slug) }))
        }}
        walks={pilgrimages.map(({ slug, href, title, stops }) => ({ slug, href, title, stops: stops.map(({ slug: stop, title: name, number, picture }) => ({ slug: stop, title: name, number, picture })) }))}
        begin={begin ?? lines[0]}
      />
    </>
  );
}
