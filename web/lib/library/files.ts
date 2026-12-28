/** Reads the two shelves from disk and checks every record. A file that does not fit stops the build and says why. */
import "server-only";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import * as schema from "./schema";

const ROOT = path.join(process.cwd(), "content");

/** What a Markdown file holds: its front matter, its text, and its name as the slug. */
export type Note<T> = T & { slug: string; body: string };

export function readShelves() {
  return {
    archive: {
      saints: readJson("archive/saints.json", z.array(schema.ArchiveSaint)),
      traditions: readJson("archive/traditions.json", z.array(schema.ArchiveTradition)),
      places: readJson("archive/places.json", z.array(schema.ArchivePlace)),
      posts: readJson("archive/posts.json", z.array(schema.ArchivePost))
    },
    editorial: {
      saints: readNotes("editorial/saints", schema.SaintNote),
      /** Lives that nobody has approved yet. On the preview, <slug>.draft.md takes the place of <slug>.md, and git leaves it out. */
      saintDrafts: readNotes("editorial/saints", schema.SaintNote, /^[a-z0-9-]+\.draft\.md$/),
      stories: readNotes("editorial/stories", schema.StoryNote),
      collections: readNotes("editorial/collections", schema.CollectionNote),
      journal: readNotes("editorial/journal", schema.EssayNote),
      places: readNotes("editorial/places", schema.PlaceNote),
      traditions: readNotes("editorial/traditions", schema.TraditionNote),
      pilgrimages: folders("editorial/pilgrimages").map((slug) => ({
        ...readNote(`editorial/pilgrimages/${slug}/index.md`, schema.PilgrimageNote),
        slug,
        // 01-morgaon.md, 02-siddhatek.md …: the files' order is the order of the pilgrimage. The last one is the Return.
        stops: readNotes(`editorial/pilgrimages/${slug}`, schema.StopNote, /^\d\d-.+\.md$/)
          .map((stop) => ({ ...stop, slug: stop.slug.replace(/^\d\d-/, "") }))
      })),
      relations: readJson("editorial/relations.json", z.array(schema.RelationNote)),
      circles: readJson("editorial/circles.json", z.array(schema.CircleNote)),
      echoes: readJson("editorial/echoes.json", z.array(schema.EchoNote))
    },
    art: readJson("art.json", schema.Art),
    namesakes: readJson("namesakes.json", schema.Namesakes),
    wording: readJson("editorial/wording.json", z.array(schema.Wording))
  };
}

/** Changes whenever a file does. */
export const contentVersion = () =>
  readdirSync(ROOT, { recursive: true, withFileTypes: true }).reduce((newest, entry) => Math.max(newest, statSync(path.join(entry.parentPath, entry.name)).mtimeMs), 0);

function readNotes<T extends z.ZodType>(folder: string, shape: T, names = /^[a-z0-9-]+\.md$/): Note<z.infer<T>>[] {
  const directory = path.join(ROOT, folder);
  if (!existsSync(directory)) return [];
  return readdirSync(directory).filter((name) => names.test(name)).sort().map((name) => readNote(`${folder}/${name}`, shape));
}

function readNote<T extends z.ZodType>(file: string, shape: T): Note<z.infer<T>> {
  const [, head = "", body = ""] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(readFileSync(path.join(ROOT, file), "utf8")) ?? [];
  if (!head) throw new Error(`content/${file} has no front matter between two lines of ---`);
  return { ...(check(file, shape, parse(head)) as object), slug: path.basename(file, ".md").replace(/\.draft$/, ""), body: body.trim() } as Note<z.infer<T>>;
}

function readJson<T extends z.ZodType>(file: string, shape: T): z.infer<T> {
  return check(file, shape, JSON.parse(readFileSync(path.join(ROOT, file), "utf8")));
}

function check<T extends z.ZodType>(file: string, shape: T, value: unknown): z.infer<T> {
  const result = shape.safeParse(value);
  if (!result.success) throw new Error(`content/${file} does not fit:\n${z.prettifyError(result.error)}`);
  return result.data;
}

function folders(folder: string) {
  const directory = path.join(ROOT, folder);
  return existsSync(directory) ? readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort() : [];
}
