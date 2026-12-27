"use client";

import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { SearchField } from "@/components/actions/search-field";
import { useArrival } from "@/components/landscape/use-arrival";
import type { Files } from "@/components/pictures/picture";
import { floatingLights } from "@/components/water/floating";
import { Lights } from "@/components/water/lights";
import { Lotus, type Lilies } from "@/components/water/lotus";
import { Ripples } from "@/components/water/ripples";
import type { Print } from "@/components/water/scene";
import { flowersFor, LEAVES, type OnWater } from "@/lib/design/pond";
import { savesData } from "@/lib/design/saves-data";
import { vars } from "@/lib/design/vars";
import { find, prepare } from "@/lib/library/search";
import { enterPond } from "./arrival";
import styles from "./pond.module.css";
import { Rising } from "./rising";

type Props = {
  saints: Array<{ slug: string; sit: Route; name: string; sortName: string; names: string[] }>;
  lilies: Lilies;
  /** The same water for a screen that is wider than high, seen from the left and from the right, and for a phone, from above and from below. */
  water: { wide: ReactNode[]; tall: ReactNode[] };
  /** What somebody walks through who comes from its picture on Home or on Experiences. */
  print: Record<Print, Files>;
  /** What the pond is called. */
  children: ReactNode;
};

/** A few lights, faint by day. None of them passes behind the words in the middle. */
const LIGHTS = floatingLights(24, (x) => (Math.abs(x - 50) < 18 ? [84, 24] : [103, 1]));

/**
 * The pond. Whoever has a mouse sees a name at each lotus. The one that is chosen crosses the water, opens, and gives its light
 * to the page of that saint. Without movement the page simply opens. Where not all of them have room, they take turns.
 */
export function Pond({ saints, lilies, water, print, children }: Props) {
  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);
  const enter = useMemo(() => enterPond(print), [print]);
  const [turn, setTurn] = useState(0);
  const [called, setCalled] = useState<string>();
  const [finding, setFinding] = useState(false);
  const [question, setQuestion] = useState("");
  /** The flower somebody has chosen, and where it lay in the window. */
  const [rising, setRising] = useState<{ slug: string; from: DOMRect }>();
  const places = useRef(new Map<string, HTMLAnchorElement>());
  const field = useRef<HTMLInputElement>(null);
  const wayIn = useRef<HTMLDivElement>(null);

  const shelf = useMemo(() => prepare(saints.map((saint) => ({ ...saint, title: saint.name }))), [saints]);
  const found = question.trim() ? find(shelf, question) : saints.toSorted((one, other) => one.sortName.localeCompare(other.sortName));
  const waters = useMemo(() => flowersFor(saints), [saints]);
  const flowers = waters[turn] ?? [];
  const nameOf = (slug?: string) => saints.find((saint) => saint.slug === slug)?.name;

  // The petals are no part of the page, and heavy. Where every megabyte counts, the pond simply opens.
  useArrival("lotus-pond", top, enter, savesData);

  // Whoever comes back finds the pond as it was before, with the same lotuses on it.
  useEffect(() => () => {
    setRising(undefined);
    setCalled(undefined);
    setFinding(false);
    setQuestion("");
  }, []);

  const look = (into: boolean) => {
    flushSync(() => setFinding(into));
    setQuestion("");
    scrollTo({ top: 0, behavior: "instant" });
    if (!into) wayIn.current?.querySelector("button")?.focus({ preventScroll: true });
    // Under a finger the keyboard would cover the names.
    else if (matchMedia("(hover: hover)").matches) field.current?.focus({ preventScroll: true });
  };

  const choose = (event: MouseEvent, slug: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    if (finding) look(false);
    // A name can also be found when its lotus is not there. Then the water turns to it, and it leaves from its place.
    flushSync(() => setTurn(waters.findIndex((flowersThere) => flowersThere.some((flower) => flower.slug === slug))));
    setRising({ slug, from: places.current.get(slug)!.firstElementChild!.getBoundingClientRect() });
  };

  return (
    <div ref={top} className={styles.pond} data-ground="celadon" data-finding={finding || undefined}>
      <div className={styles.water} data-painting>
        {water.wide.map((side, at) => <span key={at} className={styles.wide}>{side}</span>)}
        {water.tall.map((side, at) => <span key={at} className={styles.tall}>{side}</span>)}
      </div>
      <Ripples />
      <Lights of={LIGHTS} />

      <div className={styles.name} inert={finding}>{children}</div>
      <div className={styles.lilies} data-lilies inert={finding}>
        {LEAVES.map(({ leaf, near, ...at }, place) => <span key={place} className={styles.leaf} data-leaf style={vars({ ...placeOf(at), "--near": near, "--late": (place * 1.37) % 7 })}>{lilies.leaves[leaf]}</span>)}
        <ul key={turn} aria-label="Choose a saint">
          {flowers.map((flower, place) => (
            <li key={flower.slug} className={styles.flower} style={vars({ ...placeOf(flower), "--near": flower.near, "--late": (place * 0.83) % 6, "--after": (place * 126) % 900, "--layer": Math.round(flower.wide[1] + 5) })}>
              <PageLink
                ref={(link) => { if (link) places.current.set(flower.slug, link); }}
                href={flower.sit}
                aria-label={`Sit with ${flower.name}`}
                onClick={(event) => choose(event, flower.slug)}
                onMouseMove={({ movementX, movementY }) => {
                  // A lotus may also come up below a mouse that lies still. That is not pointing.
                  if (movementX || movementY) setCalled(flower.slug);
                }}
                onMouseLeave={() => setCalled(undefined)}
                onFocusCapture={() => setCalled(flower.slug)}
                onBlur={() => setCalled(undefined)}
              >
                <Lotus flower={flower} lilies={lilies} risen={flower.slug === rising?.slug} />
              </PageLink>
            </li>
          ))}
        </ul>
      </div>
      <div ref={wayIn} className={styles.call} data-call inert={finding}>
        <p className="type-heading"><em>{nameOf(called) ?? "Choose a lotus"}</em></p>
        <div className={styles.ways}>
          {waters.length > 1 && <Action onClick={() => setTurn((turn + 1) % waters.length)}>Other lotuses</Action>}
          <Action tone="accent" onClick={() => look(true)}>Find a name</Action>
        </div>
      </div>

      {finding && (
        <div role="presentation" className={`page ${styles.names}`} onKeyDown={({ key }) => { if (key === "Escape") look(false); }}>
          <Action arrow="left" tone="accent" onClick={() => look(false)}>All lotuses</Action>
          <h2 className="type-title">Find a <em>name</em></h2>
          <div className={styles.field}><SearchField ref={field} label="Search the saints" value={question} onChange={({ target: { value } }) => setQuestion(value)} /></div>
          <ul>{found.map(({ slug, sit, name }) => <li key={slug}><PageLink href={sit} className="type-name" onClick={(event) => choose(event, slug)}>{name}</PageLink></li>)}</ul>
          {!found.length && <p className="type-body">Try a shorter name or another spelling.</p>}
        </div>
      )}

      {rising && (
        <Rising from={rising.from} name={nameOf(rising.slug)!} onThere={() => router.push(saints.find(({ slug }) => slug === rising.slug)!.sit)}>
          <Lotus flower={{ hue: flowers.find(({ slug }) => slug === rising.slug)!.hue, form: "half" }} lilies={lilies} />
        </Rising>
      )}
    </div>
  );
}

const placeOf = ({ wide, tall }: OnWater) => ({ "--wide-x": wide[0], "--wide-y": wide[1], "--tall-x": tall[0], "--tall-y": tall[1] });
