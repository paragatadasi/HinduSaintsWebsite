import { createHmac, randomBytes } from "node:crypto";

/** Five notes in ten minutes from one address, as on hindusaints.org before. */
const MOST = 5;
const WHILE = 10 * 60 * 1000;

/** How many notes came from whom. Not the address is kept but a print of it that nobody can read, only here, and only for those ten minutes. */
const sent = new Map<string, number>();
const secret = randomBytes(32);

/** Counts one more note from this address, or says that there were too many. Without an address nobody can be counted. */
export function isTooMany(address: string | undefined) {
  if (!address) return false;
  const who = createHmac("sha256", secret).update(address).digest("hex");
  const before = sent.get(who) ?? 0;
  if (before >= MOST) return true;
  sent.set(who, before + 1);
  setTimeout(() => {
    const left = sent.get(who)! - 1;
    if (left) sent.set(who, left);
    else sent.delete(who);
  }, WHILE).unref();
  return false;
}

/** The visitor's address, as the servers in front of this one hand it on. */
export const addressOf = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip")?.trim() || undefined;
