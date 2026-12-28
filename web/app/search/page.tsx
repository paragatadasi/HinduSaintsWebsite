import clsx from "clsx";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Band } from "@/components/frame/band";
import { Cover } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { Empty } from "@/components/states/empty";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { plain } from "@/lib/design/titles";
import { getGreeting, getLines, searchLibrary, type Line } from "@/lib/library";
import { Asking } from "./asking";
import styles from "./search.module.css";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

/** More than anybody reads. A further word brings the right one to the top. */
const MOST = 60;

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <>
      <PageOpening title="Search" />
      <Band>
        {/* The question stands in the address. What depends on it waits, the page around it does not. */}
        <Suspense fallback={<div className={styles.waiting} />}>
          <Conversation params={searchParams} />
        </Suspense>
      </Band>
    </>
  );
}

async function Conversation({ params }: { params: PageProps<"/search">["searchParams"] }) {
  const question = [(await params).q].flat()[0]?.trim() ?? "";
  return (
    <>
      <Asking asked={question} />
      {question ? <Answer question={question} /> : <Beginning />}
    </>
  );
}

async function Answer({ question }: { question: string }) {
  const found = await searchLibrary(question);
  return (
    <div>
      <p className="unseen" aria-live="polite">{found.length === 1 ? "One found" : found.length ? `${found.length} found` : "Nothing found"}</p>
      {found.length ? <Lines of={found.slice(0, MOST)} /> : (
        <Empty title="Nothing *by that name*">
          <p>A shorter part of the name often finds more. Or look around:</p>
          <Ways centred />
        </Empty>
      )}
      {found.length > MOST && <p className={`type-small quiet ${styles.more}`}>These are the {MOST} closest of {found.length}. One more word finds the right one.</p>}
    </div>
  );
}

/** One of each kind, to show what can be found here. */
const SUGGESTIONS = ["/saints/sri-rang-avadhoot", "/stories/the-blindfolded-goldsmith", "/experiences/ashtavinayak", "/places/arunachala", "/traditions/datta-sampradaya", "/collections/divine-partnerships"];

/** Before the first letter: some faces, and the ways in. */
async function Beginning() {
  const [saints, suggestions] = await Promise.all([getGreeting(), getLines(SUGGESTIONS.map((href) => ({ href })))]);
  return (
    <div className={styles.beginning}>
      <ul className={styles.faces}>{saints.map((saint) => <li key={saint.slug}><Morph of="saint" slug={saint.slug}><Cover saint={saint} sizes="(width < 720px) 29vw, 14rem" first /></Morph></li>)}</ul>
      <div className={styles.part}><SectionHead title="Explore" /><Ways /></div>
      <div className={styles.part}><SectionHead title="Suggestions" /><Lines of={suggestions} /></div>
    </div>
  );
}

const Ways = ({ centred }: { centred?: boolean }) => (
  <nav aria-label="Look around" className={clsx(styles.ways, centred && styles.centred)}>
    <Action href="/saints" tone="quiet">Saints</Action>
    <Action href="/stories" tone="quiet">Stories</Action>
    <Action href="/traditions" tone="quiet">Traditions</Action>
    <Action href="/map" tone="quiet">Map</Action>
    <Action href="/experiences/constellation" tone="quiet">The Constellation of Saints</Action>
  </nav>
);

/** What was found: its name, and what it is. No pictures, so that a phone shows many of them at once. */
const Lines = ({ of }: { of: Array<Line & { excerpt?: string }> }) => (
  <ul>
    {of.map(({ href, title, over, excerpt }) => (
      <li key={href}>
        <PageLink href={href} className={styles.line}>
          <strong className="type-body">{plain(title)}</strong>
          <span className="type-small quiet">{over}</span>
          {excerpt && <span className={`type-small quiet ${styles.excerpt}`}>{excerpt}</span>}
        </PageLink>
      </li>
    ))}
  </ul>
);
