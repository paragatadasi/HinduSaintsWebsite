import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Hour } from "@/components/landscape/entrance";
import { Cuts, Orb } from "@/components/landscape/marks";
import { Doorway } from "@/components/landscape/doorway";
import { nameOfPlace, spotOfPlace } from "@/components/map/drawn";
import { placePictures } from "@/components/map/placing";
import { BUNDLE } from "@/components/map/reach";
import { ArchShape } from "@/components/pictures/arch";
import { Crop } from "@/components/pictures/crop";
import { Face } from "@/components/pictures/face";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { Strand } from "@/components/sky/thread";
import { byCentury } from "@/lib/centuries";
import { GUESTS, sceneAt } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import { getArt, getNetwork, getPlaces, getSaints, pickSaints } from "@/lib/library";
import { isPreview } from "@/lib/stage";
import { Card } from "./card";
import styles from "./cards.module.css";
import { Pinned } from "./map";

export const metadata: Metadata = { title: "Banners", robots: { index: false } };

/** Every banner that a link to one of our main pages shows (lib/share.ts). docs/design-system.md says how a picture is taken of them. Only on the preview stage. */
export default async function CardsPage() {
  if (!isPreview) notFound();
  return (
    <div className={styles.cards}>
      <Card name="home" title={["Step into", "the world of", "*the saints*"]} ground="parchment" size={8.8}><Shown src="/art/scenes/river-tall.webp" left={0} top={-8} wide={104} /></Card>
      <Card name="saints" title={["Meet *the saints*"]} ground="paper"><Fan /></Card>
      <Card name="stories" title={["Stories from", "the lives of", "*the saints*"]} ground="forest" size={8.8}><Shown src="/art/posters/stories/the-tiger-and-the-king-2.webp" left={28} top={-27.5} wide={76} /></Card>
      <Card name="journal" title={["Essays and", "*reflections*"]} ground="marigold"><Shown src="/art/posters/essays/the-land-where-he-walked-3.webp" left={34} top={-9} wide={66} /></Card>
      <Card name="traditions" title={["Lineages", "*and paths*"]} ground="night"><Shown src="/art/scenes/varkari-wide.webp" left={-19.4} top={-4.7} wide={119.4} /></Card>
      <Card name="map" title={["Across", "*India*"]} ground="teal" size={11}><Placed left={50} top={1.4} wide={45}><Map /></Placed></Card>
      <Card name="experiences" title={["Experiences"]} ground="paper"><Arches /></Card>
      <Card name="lives-intertwined" title={["Lives", "*intertwined*"]} ground="night"><Web /></Card>
      <Card name="timeline" title={["Through", "the *centuries*"]} ground="oxblood" size={8.2}><Centuries /></Card>
      <Card name="about" title={["Just", "*Love.*"]} ground="dawn" stands="beside" size={17}>
        <Shown src="/art/about/rays.svg" left={1} top={-1.5} wide={57} />
        <Shown src="/art/about/sun.svg" left={1} top={-1.5} wide={57} />
        <Shown src="/art/about/guruji.webp" left={-0.1} top={3} wide={46} />
      </Card>
      <Card name="ashtavinayak" title={["The", "Ashtavinayak", "*Yatra*"]} ground="marigold" size={7.6}>
        <Sky of="ashtavinayak" sun={[72, 16.8, 31]} />
        <Shown src="/art/land/dawn-hills.webp" left={-6} top={13} wide={112} />
        <Shown src="/art/land/dawn-ground.webp" left={-10} top={22} wide={122} />
        <Shown src="/art/land/dawn-tree.webp" left={82} top={14.5} wide={27} />
        <Shown src="/art/land/dawn-temple.webp" left={53.5} top={25} wide={37} />
        <Shown src="/art/land/dawn-field.webp" left={-10} top={24.5} wide={124} />
      </Card>
      <Card name="lotus-pond" title={["The Lotus", "*Pond*"]} ground="celadon" inset={9}><Pond /></Card>
      <Card name="twelve-forests" title={["The Twelve", "Forests", "*of Vraj*"]} ground="clay" size={7.6}>
        <Sky of="twelve-forests" sun={[59, 20, 32]} />
        <Shown src="/art/land/dusk-far.webp" left={-2} top={9.5} wide={126} />
        <Shown src="/art/land/dusk-river.webp" left={-10} top={18} wide={120} />
        <Shown src="/art/land/dusk-tall.webp" left={65} top={-2} wide={38} />
      </Card>
      <Card name="constellation" title={["The Constellation", "*of Saints*"]} ground="night" size={7.4}><Hour of="constellation" /></Card>
    </div>
  );
}

/** Something on a card: how far from its left and its upper edge, how wide and how high, in hundredths of its width. */
const Placed = ({ left, top, wide, high, turned, children }: { left: number; top: number; wide: number; high?: number; turned?: number; children: ReactNode }) =>
  <div className={styles.placed} style={vars({ "--left": left, "--top": top, "--wide": wide, "--high": high === undefined ? undefined : `${high}cqw`, "--turned": turned })}>{children}</div>;

/** One of our pictures, whole. What lies beyond the card is cut off. */
const Shown = async ({ src, ...place }: { src: `/art/${string}`; left: number; top: number; wide: number; turned?: number }) => <Placed {...place}><Picture of={await getArt(src)} sizes="75rem" first decorative /></Placed>;

/** The sky of a pilgrimage, with Ganesha or Krishna in its sun: the middle of the sun, and its size. */
async function Sky({ of, sun: [x, y, size] }: { of: keyof typeof GUESTS; sun: [x: number, y: number, size: number] }) {
  const { sky: [above, below], orb } = sceneAt(of), { src, middle, wide } = GUESTS[of];
  return (
    <div className={styles.sky} style={vars({ "--above": above, "--below": below })}>
      <Cuts />
      <Placed left={x - size / 2} top={y - size / 2} wide={size} high={size}><Orb ink={orb} /></Placed>
      <Shown src={src} left={x - size * wide * middle[0]} top={y - size * wide * middle[1]} wide={size * wide} />
    </div>
  );
}

/** Five faces, as they lie on Home. */
const FAN: Array<[slug: string, left: number, top: number, turned: number]> = [
  ["sri-ramakrishna-paramahamsa", -3, 31.5, -9], ["sri-sarada-devi", 77, 31.5, 9], ["sri-anandamoyi-ma", 16, 27.5, -4.5], ["sri-neem-karoli-baba", 58, 27.5, 4.5], ["sri-shirdi-sai-baba", 37, 25.5, 0]
];
async function Fan() {
  const saints = await pickSaints(FAN.map(([slug]) => slug));
  return FAN.map(([slug, left, top, turned]) => {
    const { ground, portrait } = saints.find((saint) => saint.slug === slug)!;
    return portrait && <Placed key={slug} left={left} top={top} wide={26} turned={turned}><span className={styles.portrait} data-ground={ground}><Crop of={portrait} framing="cover" sizes="26rem" print={{ ground, toned: portrait.toned }} first decorative /></span></Placed>;
  });
}

/** India with as many portraits as there is room for. Nobody is there twice, and whoever has most connections lies on top. */
async function Map() {
  const [places, { relations }] = await Promise.all([getPlaces(), getNetwork()]), taken = new Set<string>();
  const known = (slug: string) => relations.filter(({ between }) => between.includes(slug)).length;
  const drawn = places.toSorted((one, other) => other.saints.length - one.saints.length).flatMap((place) => {
    const spot = spotOfPlace(place), faces = place.saints.filter(({ slug, portrait }) => portrait && !taken.has(slug)).toSorted((one, other) => known(other.slug) - known(one.slug)).slice(0, 3);
    if (!spot || place.scope === "state" || !faces.length) return [];
    for (const { slug } of faces) taken.add(slug);
    return [{ slug: place.slug, name: nameOfPlace(place).title, spot, faces }];
  }).slice(0, 26);
  const beside = placePictures(drawn.map(({ spot }) => spot), { size: BUNDLE, room: { x: -60, y: 0, width: 1020, height: 1000 } });
  return <Pinned places={drawn.map((place, index) => ({ ...place, at: beside[index] }))} />;
}

/** The four doors of Experiences. */
async function Arches() {
  const [pond, sky] = await Promise.all((["/art/land/day-print.webp", "/art/scenes/arch-constellation-2.webp"] as const).map(getArt));
  const views = [<Doorway key="a" to="ashtavinayak" />, <Picture key="b" of={pond} fill sizes="24rem" first decorative />, <Doorway key="c" to="twelve-forests" />, <Picture key="d" of={sky} fill sizes="24rem" first decorative />];
  return views.map((view, index) => <Placed key={view.key} left={5.4 + index * 22.8} top={25} wide={20.8}><ArchShape>{view}</ArchShape></Placed>);
}

/** Leaves and flowers on the water: which leaf, which flower, and where. */
const FLOWERS: Array<[leaf: number, flower: string | undefined, left: number, top: number, wide: number]> = [
  [5, undefined, 52, 5, 11], [2, "pink-half", 66, 3.5, 13], [1, undefined, 84, 8, 12], [4, "white-half", 73, 14, 15], [3, "pink-bud", 91, 19, 14], [6, undefined, 54, 22, 14],
  [1, "pink-open", 60, 28, 24], [5, undefined, 85, 31, 16], [2, "white-open", 78, 40, 22], [4, "pink-half", 46, 41, 17]
];
const Pond = () => (
  <>
    <Placed left={0} top={0} wide={100} high={52.5}><Water /></Placed>
    {FLOWERS.map(([leaf, flower, left, top, wide]) => (
      <Placed key={`${left} ${top}`} left={left} top={top} wide={wide}>
        <Shown src={`/art/pond/leaf-${leaf}.webp`} left={0} top={0} wide={wide} />
        {flower && <Shown src={`/art/pond/lotus-${flower}.webp`} left={wide * 0.12} top={wide * -0.16} wide={wide * 0.76} />}
      </Placed>
    ))}
  </>
);
const Water = async () => <Picture of={await getArt("/art/pond/water-wide.webp")} fill sizes="75rem" first decorative />;

/** Twelve lives that hang together, with every connection the archive knows between them. Where they stand is only a composition. */
const WEB: Record<string, [x: number, y: number, size: number]> = {
  "sri-sarada-devi": [51, 9, 8.5], "sri-swami-vivekananda": [65.5, 6, 6.5], "sri-ramakrishna-paramahamsa": [61, 19.5, 11], "sri-tailanga-swami": [53.5, 34, 6.5], "sri-lahiri-mahasaya": [60, 45, 7.5],
  "mahavatar-kriya-babaji": [73, 47, 7], "sri-paramahansa-yogananda": [74, 32, 10.5], "sri-ramana-maharishi": [88, 43.5, 8.5], "sri-anandamoyi-ma": [89, 25, 12], "sri-sitaramdas-omkarnath": [77.5, 16, 6.5],
  "sri-neem-karoli-baba": [94, 9, 8], "sri-bhagavan-nityananda": [82.5, 5, 6]
};
async function Web() {
  const { saints, relations } = await getNetwork();
  return (
    <>
      <Placed left={0} top={0} wide={100} high={52.5}><Night /></Placed>
      <svg className={styles.threads} viewBox="0 0 100 52.5" aria-hidden="true">
        {relations.filter(({ between }) => between.every((slug) => slug in WEB)).map(({ between: [one, other], kind }) => {
          const [from, to] = [WEB[one], WEB[other]].toSorted(([left], [right]) => left - right), middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + Math.abs(to[0] - from[0]) * 0.12];
          return <Strand key={`${one} ${other}`} kind={kind} d={`M${from[0]} ${from[1]}Q${middle.join(" ")} ${to[0]} ${to[1]}`} />;
        })}
      </svg>
      {Object.entries(WEB).map(([slug, [x, y, size]]) => {
        const saint = saints.find((one) => one.slug === slug);
        return saint && <Placed key={slug} left={x - size / 2} top={y - size / 2} wide={size}><Medallion portrait={saint.portrait} name={saint.name} ground="night" size="100%" seen="12rem" /></Placed>;
      })}
    </>
  );
}
const Night = async () => <Picture of={await getArt("/art/sky/night.webp")} fill sizes="75rem" first decorative />;

/** Faces from the oldest to the newest. */
async function Centuries() {
  const faces = byCentury(await getSaints()).flatMap(({ saints }) => saints).filter(({ portrait }) => portrait).slice(0, 132);
  return <div className={styles.faces} style={vars({ "--print": "url(#tone-oxblood)" })}>{faces.map(({ slug, portrait, name }) => <span key={slug}><Face portrait={portrait} name={name} /></span>)}</div>;
}
