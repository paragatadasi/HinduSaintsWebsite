/** What Chrome knows about the way to a phone. Safari and Firefox say nothing, and count as fast. */
type Connection = { saveData?: boolean; effectiveType?: string };

/**
 * Whether every megabyte counts: somebody told their phone to save data, or its network is slow just now. Then a page loads
 * what is on it, and nothing for later. Ask when something is about to be loaded, because a train goes on.
 */
export function savesData() {
  const connection = typeof navigator === "undefined" ? undefined : (navigator as { connection?: Connection }).connection;
  return Boolean(connection?.saveData || (connection?.effectiveType ?? "4g") !== "4g");
}
