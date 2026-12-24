/** Proxies that compress a response mark its tag as weak, so W/ and -gzip are ignored. */
export function matchesEtag(header: string | null, etag: string) {
  return header?.split(",").some((candidate) => candidate.trim().replace(/^W\//, "").replace(/-gzip"$/, "\"") === etag) ?? false;
}
