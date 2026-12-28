/**
 * A life, and words its saint really said, in the order they are read. The words stand where the text takes a breath: before its
 * first chapter, and evenly between the others. Right after a quotation they would be the second one in a row, so they wait for
 * the end of a chapter that closes in the text's own words. Where there is none, they stay.
 */
export function spread<Saying extends object>(markdown: string, sayings: Saying[]): Array<string | Saying> {
  const chapters = markdown.split(/^(?=## )/m).filter((chapter) => chapter.trim());
  const places: number[] = [];
  for (const index of sayings.keys()) {
    const even = Math.round((index * (chapters.length - 1)) / Math.max(1, sayings.length - 1));
    const calm = chapters.findIndex((chapter, place) => place >= even && !places.includes(place) && !endsInQuotation(chapter));
    places.push(calm < 0 ? even : calm);
  }
  const parts: Array<string | Saying> = [];
  for (const [place, chapter] of chapters.entries()) {
    const before = parts.at(-1);
    if (typeof before === "string") parts[parts.length - 1] = before + chapter;
    else parts.push(chapter);
    parts.push(...sayings.filter((_, index) => places[index] === place));
  }
  return parts;
}

const endsInQuotation = (chapter: string) => chapter.trimEnd().split("\n").at(-1)!.startsWith(">");
