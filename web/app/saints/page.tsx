import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Cover } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { FindableWall } from "@/components/shelves/findable-wall";
import { getGreeting, getSaints } from "@/lib/library";
import { Portraits } from "./portraits";
import styles from "./saints.module.css";

export const metadata: Metadata = {
  title: "Saints",
  description: "Everybody in the archive, face to face. Find a saint by name, by another spelling, by a place or by a tradition."
};

/** A few saints in a fan, and below them everybody, in the order of the alphabet. */
export default async function SaintsPage() {
  const [greeting, saints] = await Promise.all([getGreeting(), getSaints()]);
  return (
    <>
      <h1 className="unseen">Saints</h1>
      <Portraits greeting={greeting} />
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
          // Somebody who is in the fan already is found there (portraits.tsx), and grows into their page from there.
          card: greeting.includes(saint)
            ? <div className={styles.saint}><Cover saint={saint} /></div>
            : <Morph of="saint" slug={saint.slug}><div id={saint.slug} tabIndex={-1} className={styles.saint}><Cover saint={saint} /></div></Morph>
        }))}
      />
      <Band>
        <div className={styles.onward}>
          <Action href="/timeline" arrow="right">Through the centuries</Action>
          <Action href="/lives-intertwined" arrow="right">Lives intertwined</Action>
        </div>
      </Band>
    </>
  );
}
