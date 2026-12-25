import type { Metadata } from "next";
import { Suspense } from "react";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Cover } from "@/components/pictures/cover";
import { Entry } from "@/components/pictures/entry";
import { Morph } from "@/components/pictures/morph";
import { Empty } from "@/components/states/empty";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { getGreeting, getLines, searchLibrary } from "@/lib/library";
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
    <div className={styles.answer}>
      <p className="type-action quiet" aria-live="polite">
        {found.length > MOST ? `The ${MOST} closest of ${found.length}` : found.length === 1 ? "One found" : found.length ? `${found.length} found` : "Nothing found"}
      </p>
      {found.length ? (
        <ul className="row">
          {found.slice(0, MOST).map(({ excerpt, ...line }) => (
            <li key={line.href} className={styles.found}>
              <Entry {...line} />
              {excerpt && <p className={`type-small quiet ${styles.excerpt}`}>{excerpt}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Nothing *by that name*">
          <p>A shorter part of the name often finds more. Or look around:</p>
          <Ways />
        </Empty>
      )}
    </div>
  );
}

/** One of each kind, to show what can be found here. */
const SUGGESTIONS = ["/saints/sri-rang-avadhoot", "/stories/the-parable-of-the-homa-bird", "/experiences/ashtavinayak", "/places/arunachala", "/traditions/datta-sampradaya", "/collections/divine-partnerships"];

/** Before the first letter: some faces, and the ways in. */
async function Beginning() {
  const [saints, suggestions] = await Promise.all([getGreeting(), getLines(SUGGESTIONS.map((href) => ({ href })))]);
  return (
    <div className={styles.answer}>
      <ul className="wall">{saints.map((saint) => <li key={saint.slug}><Morph of="saint" slug={saint.slug}><Cover saint={saint} first /></Morph></li>)}</ul>
      <Ways />
      <SectionHead title="Suggestions" />
      <ul className="row">{suggestions.map((line) => <li key={line.href}><Entry {...line} /></li>)}</ul>
    </div>
  );
}

const Ways = () => (
  <nav aria-label="Look around" className={styles.ways}>
    <Action href="/saints" tone="accent">Saints</Action>
    <Action href="/stories" tone="accent">Stories</Action>
    <Action href="/traditions" tone="accent">Traditions</Action>
    <Action href="/map" tone="accent">Maps</Action>
    <Action href="/lives-intertwined" tone="accent">Lives intertwined</Action>
  </nav>
);
