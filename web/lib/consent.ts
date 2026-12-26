"use client";

/**
 * What somebody answered to the cookie notice. What is kept, and under which name, is the same as on hindusaints.org before
 * this site, so an answer given there still counts: "decline", or a random ID that is made when somebody allows it.
 */
import { useSyncExternalStore } from "react";
import { SITE } from "./site";

const KEY = "hindu-saints.bhaktihub.v1";
const DECLINED = "decline";
const ID = /^[a-f0-9-]{36}$/;

const listeners = new Set<() => void>();
/** For a browser that keeps nothing. Then no is the answer until the page is loaded again. */
let unkept = false;

function read() {
  if (unkept) return DECLINED;
  try {
    const kept = localStorage.getItem(KEY) ?? "";
    return kept === DECLINED || ID.test(kept) ? kept : null;
  } catch {
    return null;
  }
}

/** Keeps the answer. Whoever says no takes the ID away with it. A yes that cannot be kept becomes a no, and this says so. */
export function answer(allows: boolean) {
  const before = read();
  try {
    localStorage.setItem(KEY, !allows ? DECLINED : before && before !== DECLINED ? before : crypto.randomUUID());
    unkept = false;
  } catch {
    unkept = true;
  }
  for (const listener of listeners) listener();
  return !unkept;
}

/** Whether somebody allows it, null as long as they have not answered, and undefined until the browser has been asked. */
export function useAnswer() {
  const kept = useSyncExternalStore(subscribe, read, () => undefined);
  return kept && kept !== DECLINED ? true : kept === DECLINED ? false : kept;
}

/** Another tab may answer, too. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

/**
 * Tells BhaktiHub that somebody who allows it has opened this page: which one, and never what follows its address. Only the
 * real site measures, no preview and no developer's computer.
 */
export function measure(path: string) {
  const id = read();
  if (location.origin !== SITE.address.origin || !id || id === DECLINED || !/^\/[a-z0-9/-]*$/.test(path)) return;
  fetch("https://bhaktihub.io/t/collect", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    body: JSON.stringify({ k: "2ba8ad04bb036e5f28c371f7", vid: id, type: "pageview", path, url: location.origin + path })
  }).catch(() => {});
}
