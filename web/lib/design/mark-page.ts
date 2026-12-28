/** What is so for the whole page at the moment: it has a ribbon, the small sun is rising over it, a sheet covers it, a mouse is where a push goes sideways, or somebody searches in the header. */
type Mark = "data-ribbon" | "data-arrival" | "data-covered" | "data-sideways" | "data-searching";

/**
 * Marks the root of the document, for a rule in a stylesheet, and gives back how the mark is taken away. `html:has(…)` would
 * say the same, but the browser asks that again whenever anything is added to a page, and looks at all of the page anew.
 */
export function markPage(mark: Mark) {
  const root = document.documentElement;
  root.setAttribute(mark, "");
  return () => root.removeAttribute(mark);
}

/** The same in the HTML of a page, before it is painted. The browser runs it only there, and never when React inserts it later. */
export const markedPage = (mark: Mark) => ({ __html: `<script>document.documentElement.setAttribute("${mark}", "")</script>` });
