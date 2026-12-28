import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Cover } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { FindableWall } from "@/components/shelves/findable-wall";
import { getFan, getSaints } from "@/lib/library";
import { shared } from "@/lib/share";
import { Portraits } from "./portraits";
import styles from "./saints.module.css";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Saints",
  description: "Everybody in the archive, face to face. Find a saint by name, by another spelling, by a place or by a tradition.",
  openGraph: await shared("saints")
});

/** Everybody in a fan, and below it once more on a wall, in the order of the alphabet. */
export default async function SaintsPage() {
  const [fan, saints] = await Promise.all([getFan(), getSaints()]);
  return (
    <>
      <h1 className="unseen">Saints</h1>
      <Portraits saints={fan} />
      <FindableWall
        id="everybody"
        title="All *saints*"
        label="Search saints"
        none="No saint by that name."
        wall="wall"
        items={saints.map((saint) => ({
          key: saint.slug,
          title: saint.name,
          names: [saint.shortName, ...saint.alsoKnownAs].filter((name) => name !== saint.name),
          about: [...saint.places, ...saint.traditions].map(({ name }) => name),
          card: <Morph of="saint" slug={saint.slug}><div className={styles.saint}><Cover saint={saint} /></div></Morph>
        }))}
      />
      <Band>
        <div className={styles.onward}>
          <Action href="/timeline" arrow="right">Through the centuries</Action>
          <Action href="/experiences/constellation" arrow="right">The Constellation of Saints</Action>
        </div>
      </Band>
    </>
  );
}
