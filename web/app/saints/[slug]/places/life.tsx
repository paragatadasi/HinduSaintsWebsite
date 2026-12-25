"use client";

import { Action } from "@/components/actions/action";
import { Chosen } from "@/components/frame/chosen";
import type { PaperMapView } from "@/components/map/arrange";
import { PaperMap } from "@/components/map/paper-map";
import { useNamedDeck } from "@/components/movement/use-deck";
import type { CoverSaint } from "@/components/pictures/cover";
import { SmallCovers } from "@/components/shelves/small-covers";
import { Lean } from "@/components/type/lean";

export type LifePlace = {
  slug: string;
  href: string;
  title: string;
  region?: string;
  /** What happened there in this life, or else what is known about the place. */
  told?: string;
  /** The shape of a whole state on the map. */
  shape?: string;
  drawn: boolean;
  /** Everybody else who belongs to it. */
  others: Array<CoverSaint & { slug: string }>;
  /** The chapters of the life that tell of it, then stories and essays that name this person and this place. */
  readings: Array<{ href: string; label: string }>;
};

/** The map of a life, and beside it the place that was chosen. */
export function Life({ places, view }: { places: LifePlace[]; view: PaperMapView }) {
  const deck = useNamedDeck(places.map(({ slug }) => slug));
  const { slug, href, title, region, told, shape, drawn, others, readings } = places[deck.index];
  const more = others.length && `${others.length} more ${others.length === 1 ? "saint" : "saints"}`;
  return (
    <div className="beside">
      <PaperMap view={view} chosen={slug} state={shape} onChoose={(place) => deck.turnTo(places.findIndex((other) => other.slug === place))} />
      <Chosen
        title={title}
        over={[region, more].filter(Boolean).join(" · ")}
        deck={places.length > 1 ? deck : undefined}
        one="place"
        actions={
          <>
            <Action href={href} tone="accent">Visit {title}</Action>
            {drawn && <Action href={`/map#${slug}`}>On the map</Action>}
            {readings.map((reading) => <Action key={reading.href} href={reading.href} tone="quiet">{reading.label}</Action>)}
          </>
        }
      >
        {told && <p className="type-body"><Lean>{told}</Lean></p>}
        {!drawn && <p className="type-small quiet">Not on the map yet.</p>}
        <SmallCovers saints={others} label={`More saints of ${title}`} />
      </Chosen>
    </div>
  );
}
