import { Picture } from "@/components/pictures/picture";
import type { Form, Hue } from "@/lib/design/pond";
import { getArt } from "@/lib/library";
import type { Lilies } from "./lotus";

/** The painted leaves and flowers, ready to be laid on the water. An open flower may grow, so it has the larger file. */
export async function getLilies(): Promise<Lilies> {
  const paint = async (path: `/art/pond/${string}`, sizes: string) => <Picture key={path} of={await getArt(path)} sizes={sizes} decorative />;
  const flower = async (hue: Hue, form: Form) => paint(`/art/pond/lotus-${hue}-${form}.webp`, form === "open" ? "(width < 720px) 60vw, 34vw" : "(width < 720px) 26vw, 14vw");
  const flowers = async (hue: Hue) => ({ bud: await flower(hue, "bud"), half: await flower(hue, "half"), open: await flower(hue, "open") });
  return {
    leaves: await Promise.all([1, 2, 3, 4, 5, 6].map((leaf) => paint(`/art/pond/leaf-${leaf}.webp`, "(width < 720px) 20vw, 12vw"))),
    flowers: { pink: await flowers("pink"), white: await flowers("white") }
  };
}
