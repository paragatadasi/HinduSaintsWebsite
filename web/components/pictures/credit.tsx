import { TextLink } from "@/components/actions/text-link";
import type { Picture } from "@/lib/library/schema";

/** Who made a picture, with the way to the page it comes from. Many licences ask for both wherever it is shown. */
export function Credit({ of: { credit, origin } }: { of: Pick<Picture, "credit" | "origin"> }) {
  return origin ? <TextLink href={origin}>{credit}</TextLink> : credit;
}
