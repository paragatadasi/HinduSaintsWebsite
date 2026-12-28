/**
 * The website calls some saints by another name in its addresses than the CMS does, and web/content/moved.json leads from one to the
 * other. The app knows everybody as the CMS does, so the names in the website's files are led back.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function namesInCms(web: string, ids: string[]) {
  const { saints } = JSON.parse(await readFile(path.join(web, "content/moved.json"), "utf8")) as { saints: Record<string, string | null> };
  const back = new Map(ids.flatMap((id) => (saints[id] ? [[saints[id], id] as const] : [])));
  return (slug: string) => back.get(slug) ?? slug;
}
