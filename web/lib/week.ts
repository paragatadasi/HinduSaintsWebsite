import { anchorOf } from "@/lib/design/anchors";
import { minutesFor, plainText } from "@/lib/library/text";

export type Part = {
  id: string;
  title: string;
  /** What stands before its first reading, or all of it when it has none. */
  markdown: string;
  readings: Array<{ title: string; markdown: string; minutes: number }>;
};

/**
 * The text of a collection, which was a week of posts, as somebody would look through it: an introduction, then parts
 * ("##") with their readings ("###"). What a story or an essay of the same week tells in full (`told`) is read there,
 * and does not stand here a second time.
 */
export function arrangeWeek(markdown: string, told: string[]): { introduction: string; parts: Part[] } {
  const texts = told.map(plainText);
  const isNew = (text: string) => {
    const paragraphs = text.split(/\n\s*\n/).map(plainText).filter(Boolean);
    return paragraphs.some((paragraph) => !texts.some((other) => other.includes(paragraph)));
  };
  const pieces = markdown.trim().split(/^(?=## )/m);
  const introduction = pieces[0].startsWith("## ") ? "" : pieces.shift()!.trim();
  const parts = pieces.map((piece): Part => {
    const [before, ...readings] = piece.split(/^(?=### )/m).map(titled);
    return {
      id: anchorOf(before.title),
      title: before.title,
      markdown: isNew(before.markdown) ? before.markdown : "",
      readings: readings.filter((reading) => isNew(reading.markdown)).map((reading) => ({ ...reading, minutes: minutesFor(reading.markdown) }))
    };
  });
  return { introduction, parts: parts.filter((part) => part.markdown || part.readings.length) };
}

/** Takes the heading off a piece of text. */
function titled(piece: string) {
  const [first, ...rest] = piece.split("\n");
  return { title: first.replace(/^#+\s+/, "").trim(), markdown: rest.join("\n").trim() };
}
