import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageLink } from "@/components/actions/page-link";
import { Band } from "@/components/frame/band";
import { Entry } from "@/components/pictures/entry";
import { Picture } from "@/components/pictures/picture";
import { PullQuote } from "@/components/reading/pull-quote";
import { SectionHead } from "@/components/type/section-head";
import { getArt, getLines, getSaint, type Profile } from "@/lib/library";
import { hasPart } from "../parts";
import styles from "./experiences.module.css";

export const metadata: Metadata = { title: "Experiences" };

/** The fifth part of a profile: sit with this saint, hear one of their sayings, or walk a pilgrimage they belong to. */
export default async function ExperiencesPage({ params }: PageProps<"/saints/[slug]/experiences">) {
  const saint = await getSaint((await params).slug);
  if (!hasPart(saint, "experiences")) notFound();
  const { words, pilgrimages, shortName } = saint;
  return (
    <Band>
      <div className={styles.group}>
        <SectionHead title="Experiences" />
        <div className={styles.ways}>
          <Sitting saint={saint} />
          <div className={styles.more}>
            {words[0] && <PullQuote words={words[0]} by={shortName} />}
            {pilgrimages.length > 0 && <ul className={styles.walks}>{(await getLines(pilgrimages)).map((line) => <li key={line.href}><Entry {...line} /></li>)}</ul>}
          </div>
        </div>
      </div>
    </Band>
  );
}

/** Baba sits under his neem tree at night, beside the words and not behind them. Everybody else is met by the river. */
async function Sitting({ saint: { slug, shortName, invitation } }: { saint: Profile }) {
  const scene = slug === "sri-shirdi-sai-baba"
    ? { ...await getArt("/art/scenes/sitting-night-painting.webp"), focus: { x: 60, y: 50 } }
    : await getArt("/art/scenes/sitting-river-painting.webp");
  return (
    <PageLink href={`/sit/${slug}`} className={styles.sitting} data-ground="night">
      <Picture of={scene} fill sizes="(width < 720px) 160vw, 60rem" decorative />
      <span className={styles.words}>
        <span className="type-caps">{shortName}</span>
        <strong className="type-title">Sit with me</strong>
        {invitation && <span className="type-body">{invitation}</span>}
      </span>
    </PageLink>
  );
}
