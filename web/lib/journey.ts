"use client";

/**
 * My Journey: what somebody saved, whom they met and where they left a pilgrimage. It lives in this browser tab and ends
 * with it (sessionStorage). Nothing is sent anywhere, and there is no account. Keeping it longer is a decision for the
 * team, not for a component. `choices.journey` switches it on and off: while it is off, the storage is not even read.
 */
import { useSyncExternalStore } from "react";
import { choices } from "@/lib/design/choices";

export type Kept = {
  /** The address it leads back to, with #… for a place inside a text. */
  href: string;
  title: string;
  /** Story, Saint, Collection … */
  kind: string;
  /** The passage itself, when somebody saved words and not a page. The source of a quotation stands in a second line. */
  words?: string;
};

export type Journey = {
  /** Newest first. */
  kept: Kept[];
  /** Slugs of the saints whose pages were opened, newest first. */
  met: string[];
  /** Addresses of the stories, essays and collections that were opened, newest first. */
  read: string[];
  /** The stop each pilgrimage was left at. */
  paused: Record<string, string>;
};

const KEY = "my-journey";
const EMPTY: Journey = { kept: [], met: [], read: [], paused: {} };

const listeners = new Set<() => void>();
let current: Journey | undefined;

function read(): Journey {
  if (!choices.journey) return EMPTY;
  if (current) return current;
  try {
    current = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    // Storage can be switched off. The journey then lasts until the page is reloaded.
    current = EMPTY;
  }
  return current!;
}

function write(change: Partial<Journey>) {
  if (!choices.journey) return;
  current = { ...read(), ...change };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  for (const listener of listeners) listener();
}

const newest = (one: string, all: string[]) => [one, ...all.filter((other) => other !== one)];
const same = (left: Pick<Kept, "href" | "words">) => (right: Kept) => left.href === right.href && left.words === right.words;

export const keep = (item: Kept) => write({ kept: [item, ...read().kept.filter((other) => !same(item)(other))] });
export const letGo = (item: Pick<Kept, "href" | "words">) => write({ kept: read().kept.filter((other) => !same(item)(other)) });
export const meet = (slug: string) => write({ met: newest(slug, read().met) });
export const visit = (href: string) => write({ read: newest(href, read().read) });
export const pauseAt = (pilgrimage: string, stop: string) => write({ paused: { ...read().paused, [pilgrimage]: stop } });

/** The journey at this moment, for a page that should not change under somebody's hands. */
export const journeyNow = () => read();

export const isKept = (journey: Journey, item: Pick<Kept, "href" | "words">) => journey.kept.some(same(item));

/** The journey as it is now. Empty while the page is rendered on the server. */
export function useJourney() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
