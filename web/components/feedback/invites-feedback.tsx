import { takesFeedback } from "@/lib/feedback/takes";
import { getLines } from "@/lib/library";
import { Announce } from "./announce";

/**
 * Puts the speech bubble into the header while this page is open, and says what a note is about. It belongs on every page of
 * a saint, a place, a tradition, a text and a pilgrimage. All others have *Contact us* in the footer.
 */
export async function InvitesFeedback({ href }: { href: string }) {
  const [about] = takesFeedback ? await getLines([{ href }]) : [];
  return about && <Announce about={about} />;
}
