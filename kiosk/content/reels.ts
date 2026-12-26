/**
 * The films the website tells its stories with, as rows for the entrance app. They are Instagram's reels, stored on the
 * website already, but its endpoint for the app does not name them yet. As soon as it names one, that one wins.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { KioskStory } from "../../lib/kiosk-content";

export type KioskReel = KioskStory & { title: string };

export async function readReels(web: string): Promise<KioskReel[]> {
  const folder = path.join(web, "content/editorial/stories");
  const files = (await readdir(folder)).filter((name) => name.endsWith(".md"));
  const reels = await Promise.all(files.map(async (name): Promise<KioskReel | undefined> => {
    const [, front, text = ""] = (await readFile(path.join(folder, name), "utf8")).split(/^---$/m);
    const field = (name: string) => new RegExp(`^ *${name}: *"?(.*?)"?$`, "m").exec(front)?.[1] ?? "";
    if (!/^film:$/m.test(front)) return undefined;
    const url = field("href");
    return {
      // A film that is part of a post with several pages has no address of its own.
      id: /\/reel\/([\w-]+)/.exec(url)?.[1] ?? name.slice(0, -3),
      url,
      postedAt: field("posted") ? new Date(field("posted")).toISOString() : undefined,
      title: field("title").replaceAll("*", ""),
      caption: text.trim(),
      slides: [field("still")],
      video: field("src"),
      saints: field("saints").replace(/[[\]]/g, "").split(",").map((saint) => saint.trim()).filter(Boolean)
    };
  }));
  return reels.filter((reel) => reel !== undefined).sort((one, other) => (other.postedAt ?? "").localeCompare(one.postedAt ?? ""));
}
