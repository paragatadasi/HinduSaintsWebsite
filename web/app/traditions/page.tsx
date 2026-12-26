import type { Metadata } from "next";
import { Band } from "@/components/frame/band";
import { Print } from "@/components/pictures/print";
import { Names } from "@/components/shelves/names";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { getTraditions } from "@/lib/library";
import styles from "./traditions.module.css";

export const metadata: Metadata = { title: "Traditions", description: "The lineages and paths the saints belong to." };

/** All traditions: those with a picture as prints, and the others by name, with the faces of their saints. */
export default async function TraditionsPage() {
  const traditions = await getTraditions();
  const pictured = traditions.filter(({ picture }) => picture);
  const others = traditions.filter(({ picture }) => !picture);
  return (
    <>
      <PageOpening title="Traditions" />
      {pictured.length > 0 && (
        <Band label="Traditions with a picture">
          <ul className={styles.prints}>
            {pictured.map(({ slug, href, name, over, ground, picture }, index) => <li key={slug}><Print href={href} title={name} over={over} ground={ground} picture={picture} action="Explore" sizes="(width < 720px) 44vw, 27rem" first={index < 6} /></li>)}
          </ul>
        </Band>
      )}
      {others.length > 0 && (
        <Band label="All other traditions">
          {pictured.length > 0 && <SectionHead title="More *traditions*" />}
          <Names of={others.map(({ href, name, saints }) => ({ href, name, saints, note: saints.length === 1 ? saints[0].name : `${saints.length} saints` }))} />
        </Band>
      )}
    </>
  );
}
