import type { ReactElement, ReactNode } from "react";
import { Band } from "@/components/frame/band";
import { Cover } from "@/components/pictures/cover";
import { Entry } from "@/components/pictures/entry";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Print } from "@/components/pictures/print";
import { SectionHead } from "@/components/type/section-head";
import type { Line, Place, Reading, Saint, Tradition } from "@/lib/library/records";

type Props = {
  title: string;
  /** What stands at the other end of the title: a way to everything, for example. */
  tool?: ReactNode;
  id?: string;
};

/** A named band of things to go on to. Without any of them there is no band, so no page has to ask first. */
function Shelf({ title, tool, id, layout, children }: Props & { layout: "wall" | "wall-posters" | "row"; children: ReactElement[] }) {
  if (!children.length) return null;
  return (
    <Band id={id}>
      <SectionHead title={title}>{tool}</SectionHead>
      <ul className={layout}>{children.map((child) => <li key={child.key}>{child}</li>)}</ul>
    </Band>
  );
}

/** People, as covers. */
export const SaintShelf = ({ saints, ...shelf }: Props & { saints: Saint[] }) =>
  <Shelf {...shelf} layout="wall">{saints.map((saint) => <Morph key={saint.slug} of="saint" slug={saint.slug}><Cover saint={saint} /></Morph>)}</Shelf>;

/** Stories, films, essays and collections, as posters. */
export const ReadingShelf = ({ readings, ...shelf }: Props & { readings: Reading[] }) =>
  <Shelf {...shelf} layout="wall-posters">{readings.map((reading) => <Morph key={reading.href} of="reading" slug={reading.slug}><Poster reading={reading} /></Morph>)}</Shelf>;

/** Places and traditions, as prints. */
export const PrintShelf = ({ places = [], traditions = [], ...shelf }: Props & { places?: Place[]; traditions?: Tradition[] }) => (
  <Shelf {...shelf} layout="wall-posters">
    {[
      ...places.map(({ href, name, region, ground, picture }) => <Print key={href} href={href} title={name} over={region} ground={ground} picture={picture} action="Visit" />),
      ...traditions.map(({ href, name, over, ground, picture }) => <Print key={href} href={href} title={name} over={over} ground={ground} picture={picture} action="Explore" />)
    ]}
  </Shelf>
);

/** Anything at all, as quiet lines. For the end of a text, where nothing should be louder than what was just read. */
export const LineShelf = ({ lines, ...shelf }: Props & { lines: Line[] }) =>
  <Shelf {...shelf} layout="row">{lines.map((line) => <Entry key={line.href} {...line} />)}</Shelf>;
