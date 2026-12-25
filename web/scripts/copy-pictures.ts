/**
 * Puts a copy of every picture the archive names into public/media/, so that work on the site needs neither a network
 * nor the live site. The site runs without it: what is not there comes from hindusaints.org (see next.config.ts).
 * Git ignores the folder.
 *
 *   npm run content:pictures                      fetches what is missing, at most four at a time
 *   npm run content:pictures -- --from <folder>   first takes what is in this folder, which holds a folder "media"
 */
import { constants, existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { SITE } from "../lib/site";

const { values: { from } } = parseArgs({ options: { from: { type: "string" } } });
const archive = await Promise.all(["saints", "posts"].map((name) => readFile(`content/archive/${name}.json`, "utf8")));
const missing = [...new Set(archive.join("").match(/(?<=")\/media\/[^"]+/g))].filter((address) => !existsSync(path.join("public", address)));

/** What the last pull has fetched is here already, too. */
const folders = [from, ".cache/files"].filter((folder) => folder !== undefined);
const count = { copied: 0, fetched: 0, failed: 0 };

async function bring(address: string) {
  const file = path.join("public", address);
  await mkdir(path.dirname(file), { recursive: true });
  const here = folders.map((folder) => path.join(folder, address)).find((candidate) => existsSync(candidate));
  if (here) {
    await copyFile(here, file, constants.COPYFILE_FICLONE);
    count.copied += 1;
    return;
  }
  const response = await fetch(new URL(address, SITE.address), { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  await writeFile(`${file}.part`, Buffer.from(await response.arrayBuffer()));
  await rename(`${file}.part`, file);
  count.fetched += 1;
}

const queue = missing.values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const address of queue) {
    await bring(address).catch((error: Error) => {
      count.failed += 1;
      console.error(`${address}: ${error.message}`);
    });
  }
}));
console.log(`${count.copied} copied, ${count.fetched} fetched, ${count.failed} failed`);
if (count.failed) process.exitCode = 1;
