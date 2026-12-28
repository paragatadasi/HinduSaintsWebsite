import type { Metadata } from "next";
import { Band } from "@/components/frame/band";
import { Print } from "@/components/pictures/print";
import { Names } from "@/components/shelves/names";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { getTraditions } from "@/lib/library";
import { shared } from "@/lib/share";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Traditions", description: "The lineages and paths the saints belong to.", openGraph: await shared("traditions") });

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
          <ul className="wall">
            {pictured.map(({ slug, href, name, ground, picture }, index) => <li key={slug}><Print href={href} title={name} ground={ground} picture={picture} action="Explore" sizes="(width < 720px) 44vw, 15rem" first={index < 6} /></li>)}
          </ul>
        </Band>
      )}
      {others.length > 0 && (
        <Band label="All other traditions">
          {pictured.length > 0 && <SectionHead title="More *traditions*" />}
          <Names of={others} />
        </Band>
      )}
    </>
  );
}
