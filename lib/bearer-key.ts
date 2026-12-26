import { createHash, timingSafeEqual } from "node:crypto";

/** Shorter ones could be guessed, so they count as none. */
const SHORTEST = 24;

/** Whether a request brings the key of an address that is for one machine only. Without a key on the server, nobody does. */
export function bringsKey(authorization: string | null, key: string | undefined) {
  const expected = key?.trim() ?? "";
  if (expected.length < SHORTEST || !authorization?.startsWith("Bearer ")) return false;
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(authorization.slice("Bearer ".length).trim()), hash(expected));
}
