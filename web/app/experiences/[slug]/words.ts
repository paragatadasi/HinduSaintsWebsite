import { cutAt } from "@/lib/design/lines";
import type { WalkView } from "@/lib/design/pilgrimages";

/** The words of one place, and the parts of them that are measured and moved. */
type Words = { element: HTMLElement; frame: HTMLElement; text: HTMLElement; title: HTMLElement; foot: HTMLElement };

/** The height a picture gets on a tall page, in hundredths of the scene. */
const HIGH = 100;

/**
 * Sets the words of a walk. On a laptop a text that is longer than its place moves up while people scroll. On a phone it is
 * cut below a whole line, and opens over the picture.
 */
export function wordsOf(stage: HTMLElement) {
  const all = [...stage.querySelectorAll<HTMLElement>("[data-words]")].map((element): Words => {
    const [frame, foot] = element.children as unknown as HTMLElement[];
    return { element, frame, foot, text: frame.firstElementChild as HTMLElement, title: frame.querySelector<HTMLElement>("h1, h2")! };
  });
  const over: number[] = all.map(() => 0), written: string[] = [];

  /** Everything is reset at once, then read, then written, so the browser lays the page out as rarely as possible. */
  function fit(view: WalkView, short: boolean) {
    const { height, tall, unit } = view, first = all[0], last = all.at(-1)!;
    for (const { element, frame, text } of all) {
      element.removeAttribute("data-long");
      element.removeAttribute("data-tight");
      frame.style.removeProperty("--cut");
      text.style.transform = "";
    }
    written.length = 0;
    let room: WalkView["room"];
    if (tall) {
      // The last picture gets whatever the closing words leave free.
      const free = height - last.text.offsetHeight - last.foot.offsetHeight - parseFloat(getComputedStyle(last.foot).marginTop) - 12;
      room = [short && height < 640 ? height * 0.46 : unit * HIGH, free > height * 0.24 ? Math.min(free, unit * 90) : unit * 65];
      first.element.style.setProperty("--room", `${room[0]}px`);
      last.element.style.setProperty("--room", `${room[1]}px`);
    }
    const long = all.map(({ frame, text }) => text.offsetHeight > frame.clientHeight + 4);
    all.forEach(({ element }, place) => element.toggleAttribute("data-long", long[place]));
    // The tools of the page only stand there where its title is whole.
    if (tall) first.element.toggleAttribute("data-tight", first.title.getBoundingClientRect().bottom - first.text.getBoundingClientRect().top > first.frame.clientHeight);
    // Now there is a button below, and less room for the text.
    const cuts = all.map(({ frame, text, title }, place) => {
      over[place] = long[place] && !tall ? text.offsetHeight - frame.clientHeight + 12 : 0;
      if (!long[place] || !tall) return undefined;
      const { top } = text.getBoundingClientRect();
      return cutAt([...text.querySelectorAll("p:not([data-aside])")].map((paragraph) => {
        const box = paragraph.getBoundingClientRect();
        return { top: box.top - top, height: box.height, line: parseFloat(getComputedStyle(paragraph).lineHeight) };
      }), frame.clientHeight, title.getBoundingClientRect().bottom - top);
    });
    all.forEach(({ frame }, place) => {
      if (cuts[place]) frame.style.setProperty("--cut", `${cuts[place]}px`);
    });
    return { over: [...over], room };
  }

  /** What is seen of each: words that belong to another place are not there at all. */
  function draw(shown: Record<number, { seen: number; up: number; off: number }>) {
    all.forEach(({ element, text }, place) => {
      const { seen, up, off } = shown[place] ?? { seen: 0, up: 0, off: 0 }, now = seen > 0.01 ? `${seen.toFixed(3)} ${(off - up).toFixed(1)}` : "";
      if (written[place] === now) return;
      written[place] = now;
      element.style.visibility = now ? "visible" : "hidden";
      element.inert = seen < 0.5;
      if (!now) return;
      element.style.opacity = seen.toFixed(3);
      text.style.transform = `translate3d(0, ${(off - up).toFixed(1)}px, 0)`;
      element.toggleAttribute("data-more", over[place] - up > 6);
      element.toggleAttribute("data-past", up > 6);
    });
  }

  return { all, fit, draw };
}
