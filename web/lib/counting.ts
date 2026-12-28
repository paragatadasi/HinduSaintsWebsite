/**
 * Counts which pages are opened and what breaks on them, as the cookie notice says: without a cookie, an ID or anything else
 * about who it was. The app with the CMS answers at the same address (docs/going-live.md). It adds the counts up by the day,
 * shows them to the editors under Analytics, and drops every address that is not one of ours. Nothing is counted anywhere else
 * than on the real site.
 */
import { SITE } from "./site";

type Counted = { name: "page_view" | "client_error"; path: string; value?: string };

/** As many as that app takes at once. */
const MOST = 20;
const SECONDS = 5;
/** Where in our own scripts something broke, in the only letters that app keeps. */
const OURS = /\/_next\/[A-Za-z0-9_./:-]{1,120}/;

const waiting: Counted[] = [];
/** Something that breaks again and again on one page counts once there. */
const known = new Set<string>();
let later: ReturnType<typeof setTimeout> | undefined;

export const countPage = (path: string) => count({ name: "page_view", path });

/** Says what kind of error it was, and where in our scripts. Never its message, because that may hold what somebody wrote. */
export function countError(error: unknown, file = "") {
  const { name = "", stack = "" } = error instanceof Error ? error : {};
  const trace = `${file}\n${stack}`, path = location.pathname;
  const value = `${/^[a-z][a-z0-9]{0,63}$/i.test(name) ? name : "Error"}|${OURS.exec(trace)?.[0] ?? "unknown"}`;
  // Extensions break things of their own.
  if (trace.includes("extension://") || known.has(path + value)) return;
  known.add(path + value);
  count({ name: "client_error", path, value });
}

/** What comes soon after one another goes in one request. */
function count(one: Counted) {
  if (location.origin !== SITE.address.origin) return;
  waiting.push(one);
  if (waiting.length === MOST) handIn();
  else later ??= setTimeout(handIn, SECONDS * 1000);
}

/** At the latest when somebody leaves the page (instrumentation-client.ts). */
export function handIn() {
  clearTimeout(later);
  later = undefined;
  if (waiting.length) navigator.sendBeacon("/api/telemetry", new Blob([JSON.stringify({ events: waiting.splice(0) })], { type: "application/json" }));
}
