/** A paragraph as it stands on the page: its beginning, its height, and the height of one of its lines. */
export type Paragraph = { top: number; height: number; line: number };

/**
 * Where a text that is longer than its place is cut: below the last whole line that fits. A paragraph is not begun for the
 * sake of a single line, unless it is the only one there would be. Whatever stands above `least`, a title, is never cut.
 */
export function cutAt(paragraphs: Paragraph[], room: number, least = 0) {
  const below = paragraphs.filter(({ top }) => top >= least);
  let end = least || (below[0]?.top ?? 0);
  for (const { top, height, line } of below) {
    const lines = Math.round(height / line), fit = Math.min(lines, Math.floor((room - top + 0.5) / line));
    if (fit > 1 || (fit === 1 && (lines === 1 || top === below[0].top))) end = top + fit * line;
    if (fit < lines) break;
  }
  return Math.floor(end);
}
